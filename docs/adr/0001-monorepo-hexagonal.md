# ADR-0001 : un monorepo hexagonal, le moteur au centre

- Statut : acceptée
- Décidée le 5 décembre 2026, mise en œuvre par le commit `3d162f6` (ticket #6)
- Consignée le 5 décembre 2026 (ticket #23)

## Contexte

Bouclier rend un verdict sur un paiement : « Stop », « Vérifiez » ou « Aucun signal majeur ». Une erreur de verdict coûte de l'argent à une PME. Le code qui décide doit donc pouvoir être testé seul, vite, sans réseau, et donner le même résultat à chaque fois.

Or une analyse dépend de trois services extérieurs, lents, faillibles ou payants : le DNS public, le registre des noms de domaine et un modèle d'IA. Les mêmes règles doivent aussi servir à plusieurs endroits : l'API, l'interface d'analyse, et le navigateur, qui lit l'email original collé par l'utilisateur pour en afficher l'aperçu.

## Décision

Un dépôt unique (workspace pnpm, tâches orchestrées par Turborepo), découpé selon une architecture hexagonale, en trois paquets :

| Paquet            | Dossier          | Rôle                                                                                                                                                                             |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@bouclier/core`  | `packages/core`  | Le moteur : modèle, lecture des emails et des IBAN, règles, score, pipeline. Aucune dépendance d'exécution. Il déclare ce dont il a besoin sous forme de **ports** (interfaces). |
| `@bouclier/infra` | `packages/infra` | Les **adaptateurs** de ces ports : DNS-over-HTTPS, RDAP, relecture du message par Claude, données de démonstration. Et la fonction qui les assemble.                             |
| `@bouclier/web`   | `apps/web`       | L'application Next.js : pages et API publique `/api/v1`. Un seul fichier choisit les adaptateurs : la racine de composition côté serveur.                                        |

Les dépendances vont dans un seul sens : `web` dépend de `infra` et de `core`, `infra` dépend de `core`, `core` ne dépend de rien. Les ports du moteur sont `DnsResolver`, `DomainRegistry`, `MessageReviewer` et `Clock`.

## Conséquences

Ce que l'on gagne :

- **Un moteur testable sans réseau.** Les tests injectent des doublures déterministes (`fixtureDependencies`, horloge figée au 5 décembre 2026). Le banc red team et les scénarios de démonstration tournent en quelques millisecondes.
- **Un moteur qui tourne partout.** Le cœur n'utilise que des API standard (`tsconfig` sans types Node) : le même code lit l'email côté serveur et dans le navigateur.
- **Une frontière que l'outillage fait respecter.** `@bouclier/core` ne déclare aucune dépendance et pnpm n'installe dans un paquet que ce qu'il déclare : le moteur ne peut pas importer un adaptateur, l'import échouerait à la résolution.
- **Une couverture exigeante là où elle compte.** Les seuils de couverture (90 % des lignes, 85 % des branches) portent sur le moteur seul.
- **Une démo reproductible.** Les domaines fictifs de la démo sont servis par des décorateurs placés devant les vrais adaptateurs : aucun vrai domaine n'est jamais accusé, et tout autre domaine est interrogé pour de vrai.

Ce que l'on accepte :

- Plus de configuration : un `tsconfig.json` et un script de lint par paquet, deux configurations ESLint (moteur et application).
- Les paquets sont consommés en TypeScript source (`"exports": "./src/index.ts"`), sans étape de compilation : simple pour un projet de cette taille, à revoir si un paquet devait être publié.

## Alternatives écartées

- **Une application Next.js seule, la logique dans les routes.** Plus rapide à démarrer, mais les règles auraient dépendu du framework, et les tester aurait demandé de simuler des requêtes HTTP.
- **Une architecture en couches classique** (contrôleur, service, accès aux données). Elle ne dit pas qui dépend de qui à l'extérieur : rien n'empêche le service d'appeler le DNS directement.
- **Plusieurs dépôts.** Une version à publier pour chaque changement du moteur, pour une seule équipe : un coût sans bénéfice.

## Où le vérifier

- Dépendances du moteur : [`packages/core/package.json`](../../packages/core/package.json) (aucune entrée `dependencies`)
- Ports : [`packages/core/src/ports/index.ts`](../../packages/core/src/ports/index.ts)
- Adaptateurs et assemblage : [`packages/infra/src/index.ts`](../../packages/infra/src/index.ts)
- Racine de composition : [`apps/web/src/server/engine.ts`](../../apps/web/src/server/engine.ts)
- Doublures et scénarios : [`packages/core/src/demo/scenarios.ts`](../../packages/core/src/demo/scenarios.ts)
- Seuils de couverture : [`vitest.config.ts`](../../vitest.config.ts)
- Vue d'ensemble : [architecture C4](../architecture/README.md)
