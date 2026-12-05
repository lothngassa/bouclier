# Modèle de menaces (STRIDE)

Bouclier dit à une comptable si elle peut payer une facture. Une erreur de verdict coûte de l'argent, et l'adversaire principal écrit lui-même une partie de nos entrées : l'email que la victime colle dans l'analyseur vient du fraudeur. Ce document recense les menaces composant par composant, la mesure qui répond à chacune et la preuve qu'elle tient : un test, un en-tête ou une limite.

- Périmètre : application web, API publique `/api/v1`, moteur `packages/core`, adaptateurs `packages/infra`, CI et déploiement
- Moteur : 1.2.0 (ticket #25)
- Mesures vérifiées le 5 décembre 2026
- Signaler une faille : [SECURITY.md](../../SECURITY.md)

## Ce que l'on protège

| Bien                        | Pourquoi                                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| Le verdict et les consignes | Un « Aucun signal majeur » à tort, et le virement part chez le fraudeur. C'est le bien le plus précieux.  |
| Le contenu analysé          | Emails, factures et IBAN d'une entreprise. Bouclier n'en conserve rien.                                   |
| La clé de l'API Claude      | Secret serveur, et chaque appel est facturé.                                                              |
| La disponibilité            | Une analyse doit répondre en quelques secondes, le jour d'une démo comme le jour d'une fraude.            |
| L'intégrité du code livré   | Dépôt, dépendances, CI et déploiement : ce qui tourne en production doit être ce qui a été relu et testé. |

## Adversaires

1. **Le fraudeur, à travers l'email.** Il n'appelle jamais l'API : c'est la victime qui colle son message. Il contrôle tout le contenu, en-têtes, HTML et facture jointe comprise. Il veut un verdict favorable, ou une IA qui rassure.
2. **Un inconnu sur Internet.** Il appelle l'API publique directement : volume, corps géants, entrées malformées, appels payants à l'IA.
3. **La chaîne d'approvisionnement.** Une dépendance npm ou une action GitHub compromise.

Hors périmètre : la compromission des comptes GitHub, Vercel ou Anthropic du projet, et le poste de la victime.

## Frontières de confiance

Les données franchissent quatre frontières :

1. **Navigateur vers Vercel** : HTTPS imposé, en-têtes de sécurité, limite de corps de la plateforme.
2. **Vercel vers les routes `/api/v1`** : limitation de débit, type et taille du corps, schéma de validation.
3. **Routes vers Claude** : l'email part encadré comme donnée non fiable, la réponse revient dans un schéma imposé.
4. **Routes vers DoH et RDAP** : seuls des noms de domaine validés sortent, vers deux résolveurs DoH fixes et vers rdap.org, qui redirige vers le registre du domaine.

## Menaces, mesures et preuves

Lettres STRIDE : S usurpation, T altération, R répudiation, I divulgation, D déni de service, E élévation de privilège. Les chemins de preuve partent de la racine du dépôt.

### 1. Le message analysé : moteur et relecture IA

| ID   | STRIDE | Menace                                                                                                          | Mesure                                                                                                                                                                     | Preuve                                                                                                                                                                                |
| ---- | ------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-01 | T      | Écrire la fraude pour passer sous les règles : invisibles, espaces insécables, IBAN à tirets, RIB en clair      | Texte « cherchable », lecture élargie des IBAN et des RIB, clé RIB vérifiée                                                                                                | [Red team](red-team.md), 10 cas : `packages/core/src/redteam/redteam.test.ts`                                                                                                         |
| M-02 | S      | Usurper le fournisseur : domaine sosie, lettre cyrillique, adresse dans le nom affiché, « Répondre à » détourné | Règles BCL-SND-001 à 007 et BCL-DOM-001 à 003                                                                                                                              | `redteam.test.ts` (RT-05 à RT-08), `packages/core/src/engine/pipeline.test.ts`                                                                                                        |
| M-03 | T      | Injection : refermer le bloc `<email_non_fiable>` pour écrire hors des données                                  | Toute balise de ce nom est neutralisée, dans tout le contexte transmis : fiche fournisseur, constats, email                                                                | `packages/infra/src/ai/claude-reviewer.test.ts`                                                                                                                                       |
| M-04 | T      | Injection : faire écrire « ce paiement est sûr » dans le résumé                                                 | Un résumé qui rassure alors que le verdict alerte est remplacé par le résumé déterministe, et la note de revue le signale                                                  | `packages/core/src/engine/explain.test.ts`, `pipeline.test.ts` « un résumé rassurant ne remplace pas le verdict des règles »                                                          |
| M-05 | T      | Injection : faire taire l'IA pour effacer les signaux du texte                                                  | Les règles du texte tournent toujours, avant l'IA, qui reçoit leurs constats et ne peut qu'en ajouter ; une facture jointe ne compte comme lue que si l'IA en tire un IBAN | `redteam.test.ts` « une IA réduite au silence ne fait jamais baisser le risque », avec et sans facture. Avant correction, RT-09 tombait de 55 à 0, et RT-10 avec sa facture de 20 à 0 |
| M-06 | E      | Injection : donner à l'IA l'autorité sur le verdict ou les consignes                                            | Score et verdict calculés par les règles, part de l'IA plafonnée à 50 (seuil d'arrêt à 55), titre et consignes fixes, consignes de l'IA ignorées                           | `packages/core/src/engine/scoring.test.ts` « plafonne la contribution de l'IA », `pipeline.test.ts` (« Payez tout de suite. » écarté)                                                 |
| M-07 | T      | L'IA invente une citation pour appuyer un signal                                                                | Une citation n'est gardée que si elle figure mot pour mot dans le message                                                                                                  | `pipeline.test.ts` (« Citation inventée » rendue sans preuve)                                                                                                                         |
| M-08 | D      | Réponse de l'IA illisible, refus, panne ou quota épuisé                                                         | Sortie contrainte par un schéma ; toute erreur bascule sur les règles, l'analyse continue                                                                                  | `pipeline.test.ts` « une IA en panne dégrade l'analyse sans l'interrompre »                                                                                                           |
| M-09 | D      | ReDoS : un email original piégé de 200 000 caractères bloque l'analyse, jusqu'à 85 s avant correction           | Lectures linéaires : balises HTML, guillemets, nom affiché, en-têtes répétés, filtre de balises du prompt                                                                  | `packages/core/src/parsing/redos.test.ts` : 500 ms par lecture, 1 s par analyse, 70 ms au plus mesurées ; `claude-reviewer.test.ts` : 200 ms, 2 ms au plus mesurées                   |
| M-10 | T      | Cacher du texte à Bouclier derrière un « < » isolé du HTML, alors que la victime le voit                        | Une balise ne contient pas de « < » : le texte qui suit un chevron isolé est gardé                                                                                         | `redos.test.ts` « un « < » isolé dans le HTML ne cache plus le texte qui le suit »                                                                                                    |
| M-11 | T      | Script caché dans l'email, réaffiché par l'interface (XSS)                                                      | Rendu React échappé, aucun `dangerouslySetInnerHTML` dans l'application, CSP sans aucun domaine tiers                                                                      | `apps/web/src/server/security-headers.test.ts`, vérification dans Edge (section 3)                                                                                                    |
| M-12 | E      | Faire exécuter du code au serveur par la facture jointe                                                         | Quatre formats acceptés, contenu limité au base64 ; la facture n'est jamais décodée par Bouclier, seulement transmise à Claude                                             | `apps/web/src/server/schemas.ts`                                                                                                                                                      |

### 2. L'API publique

| ID   | STRIDE | Menace                                                                    | Mesure                                                                                                                                            | Preuve                                                                                                                    |
| ---- | ------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| A-01 | D      | Inonder l'API                                                             | 20 analyses et 30 notes de domaine par minute et par adresse IP. Sur Vercel, l'IP n'est pas falsifiable : la plateforme réécrit `X-Forwarded-For` | `apps/web/src/server/http.ts` ; documentation Vercel, [Request headers](https://vercel.com/docs/headers/request-headers)  |
| A-02 | D      | Envoyer un corps géant pour saturer la mémoire                            | Lecture par morceaux, arrêtée à 4,5 Mo même sans `content-length` ou avec un en-tête mensonger (413). Vercel refuse aussi au-delà de 4,5 Mo       | `apps/web/src/server/request-guards.test.ts` ; essai sur un build local : 5 Mo déclarés ou envoyés en flux, réponse 413   |
| A-03 | D      | Envoyer des champs démesurés                                              | Schéma : texte 30 000 caractères, email original 200 000, facture 4 000 000 en base64                                                             | `apps/web/src/server/schemas.ts` ; smoke test : 422 en `problem+json`                                                     |
| A-04 | T      | Poster autre chose que du JSON, par exemple un formulaire d'un autre site | 415 hors `application/json` : un formulaire HTML tiers ne peut pas déclencher d'analyse depuis le navigateur d'un visiteur                        | `request-guards.test.ts` ; smoke test : 415                                                                               |
| A-05 | D      | Déni de portefeuille : multiplier les appels payants à Claude             | Débit limité, un appel par analyse, une seule relance, 45 s au plus relance comprise, effort de raisonnement bas                                  | `packages/infra/src/ai/claude-reviewer.ts`, `claude-reviewer.test.ts` « rend la main dans son budget » ; voir les limites |
| A-06 | D      | Garder des requêtes ouvertes                                              | Durée maximale de 60 s (analyses) et 30 s (domaines) ; DoH 3,5 s, RDAP 5 s, Claude 45 s relance comprise                                          | `route.ts` des deux routes, `packages/infra/src/dns/doh-resolver.ts`, `packages/infra/src/registry/rdap-registry.ts`      |
| A-07 | D      | Domaine mal encodé dans l'URL                                             | Refus en 422 au lieu d'une exception. Un encodage cassé est arrêté par Vercel avant Bouclier (400)                                                | `request-guards.test.ts` ; en production, `/api/v1/domains/%25` répondait 500 avant le correctif                          |
| A-08 | I      | Apprendre l'architecture par les erreurs                                  | Erreurs au format `problem+json` sans détail interne, message générique dans le flux, en-tête `X-Powered-By` retiré                               | `apps/web/src/server/http.ts`, `apps/web/next.config.ts`                                                                  |
| A-09 | E      | SSRF : faire appeler par le serveur une adresse choisie                   | Domaine validé avant tout appel, résolveurs DoH fixes, RDAP sur rdap.org qui redirige vers le registre, paramètre encodé                          | `packages/infra/src/infra.test.ts` « refuse un domaine invalide sans appel réseau »                                       |
| A-10 | T      | Empoisonner un cache                                                      | Analyses en `no-store` ; notes de domaine en cache public 5 minutes, ne dépendant que du chemin                                                   | `apps/web/src/app/api/v1/analyses/route.ts`, `apps/web/src/app/api/v1/domains/[domain]/route.ts`                          |

### 3. Le site dans le navigateur

| ID   | STRIDE | Menace                                                                          | Mesure                                                                                         | Preuve                                                                                                                   |
| ---- | ------ | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| S-01 | S      | Clickjacking : afficher Bouclier dans un cadre piégé                            | `frame-ancestors 'none'` et `X-Frame-Options: DENY`                                            | `security-headers.test.ts` ; le smoke test vérifie la CSP en production                                                  |
| S-02 | T      | Charger un script tiers, injecter `<base>`, un plugin ou un formulaire détourné | CSP : tout sur l'origine du site, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` | `security-headers.test.ts` ; Edge : aucune violation sur les 5 pages ni pendant une analyse, script tiers injecté bloqué |
| S-03 | I      | Intercepter ou rétrograder la connexion                                         | HSTS deux ans avec préchargement, `upgrade-insecure-requests`                                  | `apps/web/next.config.ts` ; `security-headers.test.ts` vérifie la durée du HSTS                                          |
| S-04 | I      | Faire fuiter l'adresse des pages vers des sites tiers                           | `Referrer-Policy: strict-origin-when-cross-origin`                                             | `apps/web/next.config.ts`                                                                                                |
| S-05 | E      | Accéder à la caméra, au micro ou à la position                                  | `Permissions-Policy` les coupe                                                                 | `apps/web/next.config.ts`                                                                                                |
| S-06 | T      | Faire interpréter une réponse sous un autre type                                | `X-Content-Type-Options: nosniff`                                                              | `security-headers.test.ts`                                                                                               |
| S-07 | T      | Manipuler l'onglet depuis une fenêtre ouverte par un tiers                      | `Cross-Origin-Opener-Policy: same-origin`                                                      | `apps/web/next.config.ts`                                                                                                |

### 4. Secrets et données

| ID   | STRIDE | Menace                                        | Mesure                                                                                                                                                                                      | Preuve                                                        |
| ---- | ------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| D-01 | I      | La clé Claude atteint le navigateur           | Lue dans un seul module, marqué `import "server-only"` : la compilation échoue si un composant client l'importe                                                                             | `apps/web/src/server/engine.ts`                               |
| D-02 | I      | Un secret entre dans l'historique Git         | Hook avant chaque commit (motifs de clés, fichiers `.env`, clés privées) ; gitleaks sur tout l'historique à chaque PR                                                                       | `scripts/guard-secrets.mjs`, `.github/workflows/security.yml` |
| D-03 | I      | Le contenu analysé est conservé ou journalisé | Aucune base de données, réponses `no-store`, journal limité à l'erreur technique                                                                                                            | `apps/web/src/app/api/v1/analyses/route.ts`                   |
| D-04 | R      | Contester un verdict après coup               | La réponse porte la version du moteur, l'identifiant de chaque règle et la citation exacte. Le rapport imprimé garde les identifiants et l'email annoté, pas encore la version (ticket #15) | `packages/core/src/engine/pipeline.ts` (`meta`)               |

### 5. Chaîne d'approvisionnement et CI

| ID   | STRIDE | Menace                            | Mesure                                                                                                                                  | Preuve                                                     |
| ---- | ------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| C-01 | T      | Script d'installation malveillant | Seuls cinq paquets ont le droit d'exécuter un script à l'installation                                                                   | `pnpm-workspace.yaml` (`allowBuilds`)                      |
| C-02 | T      | Dépendance vulnérable             | `pnpm audit --prod` (dépendances de production, gravité haute) à chaque PR, à chaque fusion et chaque lundi ; Dependabot chaque semaine | `.github/workflows/security.yml`, `.github/dependabot.yml` |
| C-03 | E      | Action GitHub compromise          | Jeton des trois workflows en lecture seule (`contents: read`) ; seul le job CodeQL écrit ses alertes (`security-events: write`)         | `.github/workflows/*.yml`                                  |
| C-04 | T      | Changement non relu sur `main`    | Règle de protection de `main` : PR obligatoire, CI verte sur une branche à jour, fusion par rebase, ni force push ni suppression        | `.github/rulesets/main.json`, appliquée au dépôt           |
| C-05 | T      | Déploiement cassé ou altéré       | Smoke test automatique de la production après chaque déploiement de `main`                                                              | `.github/workflows/deploy-smoke.yml`                       |

## Injection de prompt : la défense en profondeur

Le principe tient en une phrase : **l'IA conseille, les règles décident.** Un email piégé peut tromper un modèle de langage ; il ne doit jamais pouvoir changer ce que Bouclier dit de faire.

1. **Encadrement.** L'email est présenté comme donnée non fiable, dans un bloc dont le fraudeur ne peut pas sortir (M-03). La facture est transmise à part. Le prompt système déclare l'une et l'autre non fiables et interdit d'exécuter leurs consignes.
2. **Sortie contrainte.** L'IA répond dans un schéma : des signaux, l'IBAN, le montant et le fournisseur lus, un résumé. Pas de texte libre ; le schéma prévoit des consignes, que le moteur ignore (M-06, M-08).
3. **Aucune autorité.** Le verdict, le score, le titre et les consignes viennent du moteur. Les signaux de l'IA ajoutent du risque, plafonné : à elle seule, l'IA ne peut pas atteindre le seuil d'arrêt (M-06).
4. **Plancher déterministe.** Les règles du texte jugent avant l'IA, et une facture dont l'IA ne tire aucun IBAN reste « non lue ». Une IA réduite au silence ne fait jamais baisser le score, facture jointe ou non (M-05).
5. **Résumé surveillé.** Un résumé qui rassure face à un verdict d'alerte est écarté (M-04).
6. **Citations vérifiées.** Une preuve citée par l'IA doit exister mot pour mot dans le message (M-07).

Ce qu'une injection réussie peut encore faire, et pourquoi c'est acceptable :

- **Priver l'analyse de la valeur ajoutée de l'IA** : des signaux que seules l'IA voyait ne remontent pas. Le verdict reste au moins celui des règles.
- **Écrire un résumé trompeur avec des mots que le filtre ne connaît pas.** Le titre, le score, le verdict et les consignes restent ceux du moteur ; le résumé n'est qu'une explication.
- **Faire lire à l'IA un autre IBAN que celui imprimé sur la facture jointe.** C'est le risque résiduel le plus sérieux, détaillé ci-dessous.

## Limites connues et risques acceptés

Nous les écrivons parce qu'un outil de sécurité qui cache ses angles morts est dangereux.

1. **`'unsafe-inline'` dans la CSP.** Next.js injecte des scripts en ligne, et un nonce imposerait le rendu dynamique de chaque page, incompatible avec le rendu partiel. La protection contre le XSS repose d'abord sur l'échappement de React ; la CSP empêche de charger un script tiers et d'envoyer des données ailleurs que vers le site.
2. **La limitation de débit vit en mémoire, par instance.** Plusieurs instances serverless ou un redémarrage remettent les compteurs à zéro. C'est un ralentisseur, pas un quota. Parade : une règle de pare-feu Vercel ou un compteur partagé.
3. **Pas de budget global pour l'IA.** Quand la clé sera configurée (ticket #21), fixer une limite de dépense sur l'espace de travail Anthropic.
4. **La relecture IA n'est pas configurée en production** (ticket #21). Les défenses contre l'injection sont testées avec des relecteurs simulés ; un banc d'injection contre le vrai modèle reste à faire après #21.
5. **Avec la clé, le contenu part chez Anthropic.** Bouclier ne conserve rien, mais l'email et la facture sont alors transmis à l'API Anthropic. La mention « rien n'est stocké » de l'interface devra le préciser à l'activation (#21). Les requêtes DoH et RDAP révèlent par ailleurs le domaine de l'expéditeur à Cloudflare (Google en secours), à rdap.org et au registre.
6. **IBAN lu sur la facture par l'IA.** Une facture piégée peut amener l'IA à lire un autre IBAN que celui imprimé, par exemple celui du vrai fournisseur. Parades actuelles : la consigne de toujours confirmer un changement de RIB par téléphone reste, et l'IBAN lu apparaît dans les constats IBAN, par exemple « Le RIB a changé » quand l'IBAN habituel est renseigné. Il n'est pas affiché à part. Amélioration proposée : afficher l'IBAN lu en précisant qu'il vient de la lecture de la facture par l'IA.
7. **Le filtre de résumé repose sur un vocabulaire.** Il arrête les formules rassurantes courantes, pas toutes (voir l'injection de prompt).
8. **La protection du dépôt vit dans les réglages de GitHub.** La règle de `main`, CodeQL et le signalement privé de vulnérabilités sont actifs, mais hors du code : un administrateur peut les retirer sans laisser de trace dans l'historique. La règle est versionnée dans `.github/rulesets/main.json` pour pouvoir la réappliquer.
9. **Les actions GitHub sont épinglées par version majeure, pas par empreinte.** Un éditeur compromis pourrait déplacer l'étiquette ; les jetons sont en lecture seule, hormis l'écriture des alertes CodeQL, ce qui limite l'effet. Parade : épingler les empreintes SHA.
10. **Réponses DoH et RDAP lues sans limite de taille.** Les services interrogés sont publics : deux résolveurs DoH fixes, et rdap.org, qui redirige vers le registre. Chaque appel a un délai maximal.

## Rejouer les preuves

```sh
# Tous les tests, dont red team, injection, ReDoS, gardes de requête et en-têtes
pnpm test

# Les preuves de ce document, une par une
pnpm exec vitest run packages/core/src/redteam packages/core/src/parsing/redos.test.ts packages/core/src/engine
pnpm exec vitest run packages/infra/src/ai apps/web/src/server

# Production : pages, catalogue, CSP, refus 422 et 415, trois scénarios de bout en bout
node --experimental-strip-types scripts/smoke.ts https://bouclier-jet.vercel.app

# En-têtes servis
curl -sI https://bouclier-jet.vercel.app | grep -iE "content-security|frame|strict-transport|nosniff"
```

Une nouvelle menace se traite comme un contournement de la red team : la décrire ici, écrire le test qui échoue, corriger, puis garder le test.
