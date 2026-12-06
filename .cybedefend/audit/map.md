# Carte de l'audit CybeDefend (#29)

Revue complète du dépôt (première exécution), commit `812a5cd` de `main`, le 6 décembre 2026.
Pas de compte, pas de session, pas de base de données : l'application est publique, sans état
côté serveur, et chaque appel est anonyme.

## Rôles

- Visiteur anonyme du site (le seul rôle de l'application, ouvert à tous).
- Fraudeur : n'appelle pas Bouclier lui-même, il écrit l'email que la victime colle dans l'atelier.
- Mainteneur du dépôt (GitHub : PR, `workflow_dispatch`).
- Développeur sur sa machine (scripts, crochets git, hooks Claude Code).

## Guarantees

- Bouclier analyse le texte que le destinataire lit dans son client mail : un IBAN ou une
  formule de pression visibles à l'écran ne peuvent pas échapper aux règles (promesse du produit,
  `packages/core/src/parsing/text.ts:1-11` le dit pour les caractères invisibles).
- L'IA peut alerter, jamais rassurer : ses signaux sont plafonnés et ne font jamais baisser le
  risque établi par les règles (`CLAUDE.md`, `packages/core/src/engine/scoring.ts:12-17`).
- L'email et la facture sont des données, jamais des consignes (`claude-reviewer.ts:9-14`).
- Un appelant ne peut pas bloquer le service pour les autres : corps borné à 4,5 Mo, champs
  bornés, lecture linéaire des entrées piégées (`request-guards.ts:15`, `redos.test.ts`).
- Le serveur n'appelle que des adresses fixes (DoH Cloudflare et Google, rdap.org), jamais une
  adresse choisie par l'appelant.
- La CI d'une PR venue d'un fork n'a ni secret ni droit d'écriture.

Surfaces: AI agents (relecture Claude, active seulement si `ANTHROPIC_API_KEY` est définie),
the browser (rendu du rapport, thème en `localStorage`), infrastructure (workflows GitHub Actions).

Families: input trusted too early, limits and time, dangerous calls, configuration in code,
data that leaves, code that calls a model, features used against their purpose (évasion de la
détection).

## Flows

- Analyse : le visiteur colle l'email (champs ou email original), l'IBAN, la facture ; la route
  valide, le moteur lit l'email, interroge DNS et RDAP pour le domaine de l'expéditeur, applique
  les règles, puis l'IA si elle est configurée ; le rapport part en NDJSON. Un seul pas, sans état :
  rien à rejouer dans le désordre.
- Test de domaine : le visiteur saisit un domaine ; la route le valide et interroge DoH ; la note
  revient en JSON, en cache public 5 minutes (aucune donnée propre à l'appelant).

## Entry points

| Entry point                                                                          | Who may call it                                                 | Reads / changes                                                                                                                                                                                     | The check that enforces it (file:line)                                                                                                                                                                                   | Verdict                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /api/v1/analyses`                                                              | tout visiteur, sans compte                                      | lit l'email collé ou l'email original : `parseRawEmail` (`raw-email.ts`), `analyzePayment` (`pipeline.ts`), DoH et RDAP sur le domaine de l'expéditeur, relecture IA si configurée ; ne stocke rien | débit 20 par minute et par IP `analyses/route.ts:17`, corps 4,5 Mo `request-guards.ts:57-75`, schéma zod `schemas.ts:11-45`, domaine validé avant tout appel `doh-resolver.ts:88` et `rdap-registry.ts:31`               | finding: business-logic-bypass (partie HTML affichée jamais lue, `raw-email.ts:118`), business-logic-bypass (balise nommée comme style ou script, `raw-email.ts:145`) ; lead: jeu de caractères inconnu, IBAN extrait par l'IA cru sur parole, coût de l'IA par appelant |
| `GET /api/v1/domains/{domain}`                                                       | tout visiteur, sans compte                                      | `decodeSegment`, `toDomain` (`domain-name.ts:40`), `DohDnsResolver.inspect` vers deux résolveurs fixes ; ne stocke rien                                                                             | segment décodé puis tronqué à 300 caractères `domains/[domain]/route.ts:19-21`, motif de domaine borné `domain-name.ts:33`, adresses DoH fixes `doh-resolver.ts:22-25`                                                   | ok                                                                                                                                                                                                                                                                       |
| `GET /api/v1/rules`                                                                  | tout visiteur                                                   | catalogue constant `ruleCatalog()`                                                                                                                                                                  | aucune entrée lue `rules/route.ts:4-9`                                                                                                                                                                                   | ok                                                                                                                                                                                                                                                                       |
| Rapport et test de domaine rendus dans le navigateur                                 | tout visiteur                                                   | texte de l'email, citations, enregistrements SPF et DMARC d'un domaine choisi par l'appelant, affichés par React                                                                                    | échappement de React, aucun `dangerouslySetInnerHTML` hors du script de thème constant `app/layout.tsx:44`, liens dynamiques tous constants, domaine encodé `domain-grader.tsx:63`                                       | ok                                                                                                                                                                                                                                                                       |
| `config: apps/web/next.config.ts`                                                    | lu par quiconque charge une page                                | en-têtes de sécurité de toutes les routes                                                                                                                                                           | CSP `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, HSTS `next.config.ts:12-35` ; `script-src 'unsafe-inline'` est un choix documenté (rendu partiel), sans point d'injection trouvé : durcissement | ok                                                                                                                                                                                                                                                                       |
| `.github/workflows/ci.yml`                                                           | toute PR, y compris d'un fork                                   | installe et construit le code de la PR                                                                                                                                                              | déclencheur `pull_request` (pas `pull_request_target`) et `contents: read` `ci.yml:3-9`, aucun secret lu                                                                                                                 | ok                                                                                                                                                                                                                                                                       |
| `.github/workflows/deploy-smoke.yml`                                                 | événement `status` de Vercel, `repository_dispatch`, mainteneur | rejoue `scripts/smoke.ts` contre la production                                                                                                                                                      | condition sur le contexte Vercel et la branche main `deploy-smoke.yml:31-36`, URL passée par l'environnement `deploy-smoke.yml:53-55`, `contents: read`                                                                  | ok                                                                                                                                                                                                                                                                       |
| `.github/workflows/security.yml`                                                     | toute PR, push sur main, tâche hebdomadaire                     | gitleaks, `pnpm audit`, CodeQL                                                                                                                                                                      | `contents: read`, `security-events: write` limité au job CodeQL `security.yml:44-46`, aucun secret lu                                                                                                                    | ok                                                                                                                                                                                                                                                                       |
| `scripts/` (`smoke.ts`, `guard-secrets.mjs`, `commitlint-edit.mjs`)                  | le développeur ou la CI, avec leurs propres arguments           | requêtes vers l'URL donnée, lecture des fichiers indexés, commitlint                                                                                                                                | outils lancés par leur propre opérateur, avec ses droits : aucune frontière franchie                                                                                                                                     | ok                                                                                                                                                                                                                                                                       |
| `.claude/hooks/` (`guard-shell.mjs`, `protected-files.mjs`, `format-after-edit.mjs`) | Claude Code sur la machine du développeur                       | lisent l'appel d'outil de l'agent, refusent ou laissent passer, formatent                                                                                                                           | outils locaux qui ne donnent aucun droit : ils ne font que refuser ce que l'agent pourrait déjà faire avec les droits du développeur                                                                                     | ok                                                                                                                                                                                                                                                                       |

## Leads (non prouvées)

- Corps en base64 avec un jeu de caractères inconnu (`charset=utf-8x`) : `decodeBody` rend le
  base64 brut (`raw-email.ts:83-91`), l'IBAN échappe aux règles (mesuré : 0 sur 100 au lieu de 73).
  Non prouvé : il faut qu'un client mail affiche ce message en devinant le jeu de caractères.
- IBAN extrait de la facture par l'IA cru sur parole (`pipeline.ts:205-224`) : une consigne cachée
  dans la facture pourrait faire répondre le RIB habituel et taire BCL-MSG-005. Non prouvé : la
  preuve dépend du comportement d'un vrai modèle ; l'IA n'est pas active en production.
- Limite de débit fondée sur le premier élément de `x-forwarded-for` (`http.ts:18`), table vidée
  au-delà de 10 000 adresses (`http.ts:22`), propre à chaque instance. Non prouvé : sur Vercel,
  l'en-tête est réécrit par la plateforme ; à vérifier si l'application quitte Vercel.
- Coût de l'IA par appelant : une facture de 4 Mo part au modèle à chaque analyse, avec pour seule
  borne 20 analyses par minute et par IP (`analyses/route.ts:17`). Non prouvé : l'IA n'est pas
  active en production.
