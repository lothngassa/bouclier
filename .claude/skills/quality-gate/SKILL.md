---
name: quality-gate
description: "Passe la barrière qualité complète du dépôt (format, lint, types, tests et couverture, build, messages de commit, secrets) et rend un tableau de résultats mesurés. À lancer avant de dire qu'un travail est prêt, avant de sortir une PR du brouillon et avant chaque fusion."
argument-hint: "[rapide]"
---

# Barrière qualité

Mode demandé (vide ou `rapide`) : $ARGUMENTS

## Quand l'utiliser

- Avant d'annoncer qu'une tâche est finie : on ne dit « prêt » qu'après cette barrière.
- Avant de sortir une PR du brouillon, et après un rebase sur `main` (règle 12 du plan).
- Le mode `rapide` saute la couverture et le build, pour un point d'étape en cours de travail.

## Étapes

1. **État de départ.** `git status --short` et `git log --oneline origin/main..HEAD`. Si des
   fichiers ne sont pas commités, le dire : la barrière juge l'arbre de travail tel qu'il est.
2. **Contrôles, dans cet ordre, un appel par contrôle, arrêt au premier échec.** Ce sont ceux de
   la CI (`.github/workflows/ci.yml`) :

   | Contrôle            | Commande                                                                                                | Mode rapide |
   | ------------------- | ------------------------------------------------------------------------------------------------------- | ----------- |
   | Format              | `pnpm format:check`                                                                                     | oui         |
   | Lint                | `pnpm lint`                                                                                             | oui         |
   | Types               | `pnpm typecheck`                                                                                        | oui         |
   | Tests et couverture | `pnpm test:coverage` (seuils du moteur dans `vitest.config.ts`) ; en mode rapide `pnpm test`            | oui         |
   | Build               | `pnpm --filter @bouclier/web build`                                                                     | non         |
   | Commits             | `pnpm exec commitlint --from origin/main --to HEAD`                                                     | oui         |
   | Secrets             | `git diff --name-only --diff-filter=d -z origin/main...HEAD \| xargs -0 node scripts/guard-secrets.mjs` | oui         |

3. **En cas d'échec.** Citer l'erreur telle quelle (vingt lignes au plus), en donner la cause,
   proposer la correction. Interdits : `--no-verify`, baisser un seuil de couverture, `.skip` sur
   un test, modifier un test pour le faire passer sans dire pourquoi il était faux. Une fois
   corrigé, relancer la barrière depuis le contrôle qui a échoué.
4. **Compte rendu.** Un tableau, chiffres recopiés de la sortie des commandes (jamais de mémoire) :

   | Contrôle | Résultat | Durée mesurée | Preuve (ligne de la sortie)              |
   | -------- | -------- | ------------- | ---------------------------------------- |
   | Tests    | vert     | `<durée>`     | `Tests <n> passed (<n>)`, lignes `<x>` % |

   Puis une phrase : « Prêt » seulement si tout est vert ; sinon ce qui bloque et la suite.

## Ce que la barrière ne couvre pas

Le comportement en production : c'est `/demo-check`. Le jugement de sécurité ou d'UX : agents
`security-auditor` et `ux-critic`.
