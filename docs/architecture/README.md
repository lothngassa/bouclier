# Architecture de Bouclier

Ce document décrit Bouclier selon le [modèle C4](https://c4model.com/) : du plus large au plus détaillé, le contexte, les conteneurs, puis les composants. Suivent le déroulé d'une analyse et la chaîne de livraison. Les choix qui structurent l'ensemble sont justifiés dans les [décisions d'architecture](../adr/README.md).

Les diagrammes sont écrits en Mermaid, rendus directement par GitHub. Légende commune :

```mermaid
flowchart LR
  p["<b>Personne</b>"]:::person
  s["<b>Bouclier</b><br/>système, conteneur ou composant"]:::system
  e["<b>Système externe</b>"]:::ext
  p ~~~ s ~~~ e
  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#ffffff
```

Un trait plein est un appel systématique ; un trait pointillé, un appel facultatif.

## Niveau 1 : le contexte

Bouclier s'intercale entre la demande de paiement et le virement. Le fraudeur ne parle jamais à Bouclier : c'est sa victime qui lui soumet l'email reçu. Bouclier ne contacte jamais l'expéditeur ; il ne lit que des informations publiques ([ADR-0002](../adr/0002-verifications-passives.md)).

```mermaid
flowchart TB
  fraudeur["<b>Fraudeur</b><br/>[Personne externe]<br/>Se fait passer pour un fournisseur"]:::ext
  compta["<b>Comptable de PME</b><br/>[Personne]<br/>Reçoit les factures et paie les fournisseurs"]:::person
  bouclier["<b>Bouclier</b><br/>[Système logiciel]<br/>Relit la demande de paiement avant le virement<br/>et rend un verdict expliqué"]:::system
  doh["<b>Résolveurs DNS publics</b><br/>[Système externe]<br/>Cloudflare, Google en secours"]:::ext
  rdap["<b>RDAP</b><br/>[Système externe]<br/>rdap.org, puis le registre du domaine"]:::ext
  claude["<b>API Claude</b><br/>[Système externe]<br/>Anthropic"]:::ext

  fraudeur -- "Envoie un email qui annonce<br/>un nouveau RIB" --> compta
  compta -- "Soumet l'email, le fournisseur habituel<br/>et la facture [HTTPS]" --> bouclier
  bouclier -- "Lit NS, MX, SPF et DMARC<br/>[DNS-over-HTTPS]" --> doh
  bouclier -- "Lit la date de création du domaine<br/>[HTTPS, JSON]" --> rdap
  bouclier -. "Fait relire le message et la facture,<br/>si une clé d'API est configurée [HTTPS]" .-> claude

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#ffffff
```

## Niveau 2 : les conteneurs

Bouclier est une application Next.js hébergée sur Vercel, sans base de données : une analyse vit le temps de la requête.

```mermaid
flowchart TB
  compta["<b>Comptable de PME</b><br/>[Personne]"]:::person

  subgraph bouclier ["Bouclier"]
    direction TB
    web["<b>Application web</b><br/>[Conteneur : React 19, dans le navigateur]<br/>Vue d'ensemble, atelier d'analyse, test de domaine,<br/>catalogue des règles, procédure d'urgence"]:::system
    server["<b>Serveur Next.js 16</b><br/>[Conteneur : fonctions Vercel]<br/>Rend les pages et sert l'API publique /api/v1,<br/>exécute le moteur de détection"]:::system
  end

  doh["<b>Résolveurs DNS publics</b><br/>[Système externe]"]:::ext
  rdap["<b>RDAP</b><br/>[Système externe]"]:::ext
  claude["<b>API Claude</b><br/>[Système externe]"]:::ext

  compta -- "Utilise [HTTPS]" --> web
  web -- "POST /api/v1/analyses : JSON en entrée,<br/>flux NDJSON en sortie<br/>GET /api/v1/domains/{domaine}" --> server
  server -- "4 requêtes en parallèle par domaine<br/>[application/dns-json]" --> doh
  server -- "[application/rdap+json]" --> rdap
  server -. "Sortie contrainte par un schéma<br/>[HTTPS]" .-> claude

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#ffffff
```

L'API publique, sans authentification, limitée en débit par adresse IP :

| Route                           | Rôle                                                              | Débit par IP  |
| ------------------------------- | ----------------------------------------------------------------- | ------------- |
| `POST /api/v1/analyses`         | Analyse une demande de paiement, diffuse la progression en NDJSON | 20 par minute |
| `GET /api/v1/domains/{domaine}` | Note d'usurpabilité d'un domaine, de A à F, et correctifs DNS     | 30 par minute |
| `GET /api/v1/rules`             | Catalogue public des règles de détection et version du moteur     | non limité    |

Les erreurs suivent le format `application/problem+json` (RFC 9457). Le corps de `POST /api/v1/analyses` doit être du JSON (415 sinon), de 4,5 Mo au plus (413 sinon), et respecter un schéma zod (422 sinon).

## Niveau 3 : les composants

Le serveur assemble trois paquets du monorepo ([ADR-0001](../adr/0001-monorepo-hexagonal.md)). Le moteur, `@bouclier/core`, ne dépend de rien et ne fait aucun appel réseau lui-même :

```mermaid
flowchart LR
  pipeline["<b>Pipeline</b><br/>[Composant : analyzePayment]<br/>6 étapes, un événement<br/>par étape et par constat"]:::system
  parsing["<b>Lecture</b><br/>email original, IBAN et RIB,<br/>adresses, domaines"]:::system
  rules["<b>Registre des règles</b><br/>19 règles : IBAN, expéditeur,<br/>domaine, message"]:::system
  similarity["<b>Sosies</b><br/>extension, sous-domaine,<br/>lettres confondables, faute de frappe"]:::system
  scoring["<b>Score</b><br/>noisy-OR, seuils 55 et 20"]:::system
  explain["<b>Explications</b><br/>titres, consignes,<br/>résumé de repli"]:::system
  ports["<b>Ports</b><br/>DnsResolver, DomainRegistry,<br/>MessageReviewer, Clock"]:::system

  pipeline --> parsing
  pipeline --> rules
  rules --> similarity
  pipeline --> scoring
  pipeline --> explain
  pipeline -- "seul accès<br/>à l'extérieur" --> ports

  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
```

Les ports sont servis par les adaptateurs de `@bouclier/infra`. Un seul fichier de l'application, la racine de composition, choisit ces adaptateurs ; la clé d'API ne quitte jamais le serveur :

```mermaid
flowchart TB
  root["<b>Racine de composition</b><br/>[apps/web : server/engine.ts]<br/>createEngineDependencies"]:::system
  route["<b>Route d'analyse</b><br/>[apps/web : POST /api/v1/analyses]"]:::system
  pipeline["<b>Pipeline</b><br/>[packages/core]"]:::system
  ports["<b>Ports</b><br/>[packages/core]"]:::system
  fixtures["<b>Décorateurs de démonstration</b><br/>[packages/infra]<br/>domaines fictifs servis sans réseau"]:::system
  dohA["<b>DohDnsResolver</b><br/>[packages/infra]"]:::system
  rdapA["<b>RdapDomainRegistry</b><br/>[packages/infra]"]:::system
  claudeA["<b>ClaudeMessageReviewer</b><br/>[packages/infra]"]:::system
  doh["<b>Résolveurs DNS publics</b>"]:::ext
  rdap["<b>RDAP</b>"]:::ext
  claude["<b>API Claude</b>"]:::ext

  root -- "fournit les dépendances" --> route
  route -- "analyzePayment(demande, dépendances)" --> pipeline
  pipeline --> ports
  ports -- "DNS et registre" --> fixtures
  fixtures -- "tout autre domaine" --> dohA
  fixtures -- "tout autre domaine" --> rdapA
  ports -. "relecture, seulement<br/>avec ANTHROPIC_API_KEY" .-> claudeA
  dohA --> doh
  rdapA --> rdap
  claudeA --> claude

  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#ffffff
```

Le même moteur sert aussi dans le navigateur : l'atelier d'analyse l'utilise pour lire l'email original collé par l'utilisateur et en afficher l'aperçu, et pour charger les scénarios de démonstration.

## Le déroulé d'une analyse

Le pipeline émet un événement à chaque étape et à chaque constat. La route les diffuse au fil de l'eau, une ligne JSON par événement : l'interface montre l'enquête réelle, pas une animation. Aucune panne d'un service externe n'interrompt l'analyse : l'étape concernée est sautée ou dégradée, et les règles continuent.

```mermaid
sequenceDiagram
  autonumber
  actor C as Comptable
  participant N as Navigateur
  participant R as Route POST /api/v1/analyses
  participant M as Moteur (analyzePayment)
  participant D as DNS public et RDAP
  participant A as API Claude

  C->>N: Colle l'email, le fournisseur habituel, joint la facture
  N->>R: Requête JSON
  R->>R: Débit, type, taille, schéma zod
  R-->>N: 200, flux application/x-ndjson
  R->>M: analyzePayment(demande, dépendances, onEvent)
  M-->>N: Étapes lecture, compte bancaire, expéditeur, et leurs constats
  opt Expéditeur hors messagerie gratuite
    par Enquête sur le domaine
      M->>D: NS, MX, TXT, _dmarc (DNS-over-HTTPS)
    and
      M->>D: Date de création (RDAP)
    end
    M-->>N: Étape domaine et ses constats
  end
  M->>M: Règles du texte, toujours avant l'IA
  opt Clé d'API configurée
    M->>A: Email encadré comme donnée non fiable, constats établis, facture
    A-->>M: Signaux, résumé, IBAN de la facture (schéma imposé)
  end
  M->>M: Score noisy-OR, verdict, consignes fixes
  M-->>N: Rapport final
  N-->>C: Verdict, preuves surlignées dans l'email, plan d'action
```

Les six étapes, dans l'ordre : lecture, compte bancaire, expéditeur, domaine, message, verdict. Le rôle exact de l'IA, et ce qu'elle ne peut pas faire, est fixé par l'[ADR-0003](../adr/0003-l-ia-explique-les-regles-decident.md) ; la formule du score, par l'[ADR-0004](../adr/0004-score-noisy-or.md).

## La chaîne de livraison

```mermaid
flowchart LR
  ticket["<b>Ticket</b><br/>critères d'acceptation"]:::system
  hooks["<b>Crochets locaux</b><br/>Prettier, secrets, commitlint ;<br/>types et tests avant push"]:::system
  pr["<b>Pull request</b><br/>Closes #N"]:::system
  ci["<b>CI</b><br/>format, lint, types,<br/>tests et couverture, build,<br/>smoke test du build"]:::system
  sec["<b>Sécurité</b><br/>gitleaks, pnpm audit,<br/>CodeQL"]:::system
  merge["<b>Fusion par rebase</b><br/>main protégée,<br/>historique linéaire"]:::system
  vercel["<b>Vercel</b><br/>build et mise en production"]:::ext
  smoke["<b>Smoke test de la production</b><br/>pages, API, trois scénarios"]:::system

  ticket --> hooks --> pr
  pr --> ci
  pr --> sec
  ci --> merge
  merge --> vercel --> smoke

  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef ext fill:#8a8a8a,stroke:#6b6b6b,color:#ffffff
```

La branche `main` n'accepte que des pull requests, fusionnées par rebase, après le contrôle « Format, lint, types, tests, build ». Dès que Vercel signale la production en ligne, un workflow rejoue les pages, l'API et les trois scénarios de démonstration contre l'URL publique.

## Où vit le code

| Dossier                                      | Contenu                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core/src/model`                    | Vocabulaire du domaine : demande de paiement, constat, rapport                                                                  |
| `packages/core/src/parsing`                  | Lecture de l'email original, des IBAN et RIB, des adresses et des domaines                                                      |
| `packages/core/src/similarity`               | Détection des domaines sosies : extension, sous-domaine, lettres confondables, faute de frappe, mot ajouté                      |
| `packages/core/src/rules`                    | Les 19 règles et leur registre, source du catalogue public                                                                      |
| `packages/core/src/engine`                   | Pipeline, score, explications                                                                                                   |
| `packages/core/src/domain-grade`             | Note d'usurpabilité d'un domaine, de A à F                                                                                      |
| `packages/core/src/ports`                    | Interfaces vers le DNS, le registre, le relecteur et l'horloge                                                                  |
| `packages/core/src/demo`                     | Doublures déterministes et les trois scénarios de démonstration                                                                 |
| `packages/core/src/redteam`                  | Corpus de dix emails de contournement et leurs tests                                                                            |
| `packages/infra/src`                         | Adaptateurs DNS-over-HTTPS, RDAP, Claude, décorateurs de démonstration, assemblage                                              |
| `apps/web/src/app`                           | Pages et routes de l'API : `(site)` pour l'accueil et `/design`, `(app)` pour les écrans de l'application, `api` pour `/api/v1` |
| `apps/web/src/server`                        | Racine de composition, gardes de requête, schémas, erreurs et limitation de débit                                               |
| `apps/web/src/features`                      | Écrans : Vue d'ensemble, atelier d'analyse, test de domaine, accueil                                                            |
| `apps/web/src/components/shell`              | Cadre de l'application : barre latérale, onglets du téléphone, ligne haute de chaque écran                                      |
| `apps/web/src/design`, `apps/web/src/styles` | Design system : couleurs mesurées sur les maquettes, thèmes clair et sombre, contrastes calculés et testés ; page `/design`     |
| `scripts`                                    | Smoke test, garde-fou contre les secrets, crochet commitlint                                                                    |

## Limites connues

- **La limitation de débit vit en mémoire, par instance.** Plusieurs instances de fonctions Vercel ont chacune leur compteur : c'est un frein contre les abus simples, pas une protection contre un déni de service distribué.
- **Aucune mémoire entre deux analyses.** Le fournisseur habituel est saisi à chaque analyse ([ADR-0002](../adr/0002-verifications-passives.md)).
- **Une analyse dépend des résolveurs publics et des registres.** S'ils ne répondent pas, l'étape domaine est sautée et le verdict repose sur les autres règles.

Les menaces étudiées et leurs parades sont détaillées dans le [modèle de menaces](../security/threat-model.md).
