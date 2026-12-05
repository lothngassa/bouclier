# Claude Code dans Bouclier

Ce dossier rend le développement assisté par IA sûr et reproductible : ce que Claude n'a pas le
droit de faire est refusé par la machine, pas seulement écrit dans une consigne ; les gestes
répétés (barrière qualité, règle de détection, ADR, contrôle de la démo) sont des skills ; les
relectures spécialisées sont des agents. Les consignes générales sont dans [CLAUDE.md](../CLAUDE.md).

```text
.claude/
├── settings.json        règles de permission et branchement des hooks (versionné)
├── hooks/               garde-fous et format, en Node (seul le format utilise Prettier), testés
├── skills/<nom>/SKILL.md gestes du projet, lancés par /<nom>
└── agents/<nom>.md      relecteurs spécialisés, en lecture seule
```

## Mise en route

- Les règles et les hooks s'appliquent aux sessions Claude Code **lancées dans ce dossier** (la
  racine du dépôt, ou un worktree qui a sa propre copie de `.claude/`). Une session lancée ailleurs
  ne les voit pas.
- Il faut Node 22 ou plus et `pnpm install` (le format après édition utilise le Prettier du dépôt).
- Les autorisations qu'on accorde d'un clic vont dans `.claude/settings.local.json`, propre à
  chaque poste et ignoré par Git.

## Défense en profondeur contre les fuites et les contournements

| Couche                   | Où                                                   | Ce qu'elle arrête                                                                      |
| ------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Règles de permission     | `settings.json`, `permissions.deny`                  | lecture des `.env` et fichiers d'identifiants, formes simples des commandes interdites |
| Hooks avant chaque outil | `hooks/guard-shell.mjs`, `hooks/protected-files.mjs` | les mêmes interdits sous toutes leurs formes, et bien d'autres (ci-dessous)            |
| Crochets Git (lefthook)  | `lefthook.yml`                                       | format, secrets indexés, commitlint, types et tests avant le push                      |
| CI                       | `.github/workflows/`                                 | tout ce qui précède, plus gitleaks sur l'historique, audit, CodeQL                     |

## Hooks

Chaque hook lit le JSON de l'outil sur son entrée standard et répond au format de Claude Code. Les
garde-fous ne répondent que « refuser » ou « demander à Loth », jamais « autoriser » : ils ne
peuvent que durcir les règles. Toute la logique est dans `hooks/lib/` et testée.

### Garde-fou shell (`guard-shell.mjs`, avant Bash et PowerShell)

| Refuse                                                                                                                                           | Demande l'accord de Loth                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `--no-verify`, `git commit -n`, `LEFTHOOK=0`, `core.hooksPath`, `lefthook uninstall`                                                             | `git push --force-with-lease` (règle 13 du plan)                                                          |
| push forcé (`--force`, `-f`, `+refspec`), suppression de branche distante, push direct sur `main`                                                | `git reset --hard`, `git clean -f`, `git checkout -- .`, `git restore`, `git stash drop`, `git branch -D` |
| `gh pr merge` et fusion par l'API : une session ne fusionne jamais                                                                               | écriture ou suppression d'un fichier garde-fou par le shell                                               |
| commit et push dans la même commande                                                                                                             | `vercel pull`, `vercel env pull`, `gh repo edit`                                                          |
| `Co-Authored-By`, « Generated with Claude », `--author`, changement de `user.name` ou `user.email`                                               |                                                                                                           |
| lecture d'un fichier de secrets (`cat .env`, `Get-Content`, `source`, `readFileSync('.env')`...)                                                 |                                                                                                           |
| affichage d'une variable sensible (`$ANTHROPIC_API_KEY`, `$env:...`, `process.env...`), `printenv`, `env`, `Get-ChildItem env:`, `gh auth token` |                                                                                                           |
| clé collée dans une commande, suppression récursive de la racine ou de `.git`, écriture d'un fichier généré                                      |                                                                                                           |

Il lit la commande comme un shell : guillemets, `&&`, `;`, `|`, redirections, heredocs et
here-strings. Le texte d'un message de commit, d'un titre de PR ou d'un motif de recherche n'est
donc pas pris pour une option : `git commit -m "refuse --no-verify"` et
`rg "process.env.ANTHROPIC_API_KEY"` passent.

### Fichiers protégés (`protected-files.mjs`, avant Read, Grep, Edit, Write, MultiEdit, NotebookEdit)

| Fichiers                                                                                                                                                                                                                                                                             | Décision                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------ |
| secrets : `.env*` (sauf `.env.example`), `.vercel/`, `*.pem`, `*.key`, `id_rsa`, `credentials*.json`, `.git-credentials`, `.netrc`                                                                                                                                                   | refus, en lecture comme en écriture        |
| tout texte écrit qui contient une clé (Anthropic, AWS, GitHub, Vercel, clé privée)                                                                                                                                                                                                   | refus                                      |
| fichiers générés : `pnpm-lock.yaml`, `next-env.d.ts`, `node_modules/`, `.next/`, `coverage/`, `dist/`, `.git/`                                                                                                                                                                       | refus en écriture                          |
| garde-fous : `CLAUDE.md`, `.claude/settings*.json`, `.claude/hooks/`, `lefthook.yml`, `commitlint.config.mjs`, `scripts/guard-secrets.mjs`, `.github/`, configs ESLint, TypeScript, Vitest, Prettier, `package.json`, `turbo.json`, `pnpm-workspace.yaml`, `apps/web/next.config.ts` | modification permise après le clic de Loth |

### Format après édition (`format-after-edit.mjs`, après Edit, Write, MultiEdit)

Passe Prettier, avec la configuration du dépôt (plugin Tailwind compris), sur le fichier que
Claude vient d'écrire, en respectant `.gitignore` et `.prettierignore`. Il prévient Claude quand
le fichier a changé ou quand Prettier n'a pas pu le lire (fichier invalide).

### Échec fermé, échec ouvert

Si un garde-fou plante, dépasse son délai ou ne peut pas se charger, l'action est **bloquée**
(`onFailure: "block"`, code 2). Le format après édition, lui, n'annule jamais une édition.

### Limites assumées

Le garde-fou shell lit la ligne de commande, il n'exécute rien : un script qui ouvre un secret de
lui-même lui échappe, comme `grep -r` lancé sur tout le dépôt. Les autres couches (permissions,
`.gitignore`, crochet pre-commit, gitleaks) restent en place pour ces cas.

### Tests

```bash
pnpm exec vitest run .claude
```

`hooks/lib/*.test.ts` testent les règles cas par cas (refus, demandes, et travail normal qui doit
passer sans friction) ; `hooks/hooks.test.ts` lance les scripts exactement comme Claude Code, à
partir des commandes de `settings.json`, et vérifie les critères du ticket #22 ;
`claude-config.test.ts` vérifie que chaque skill et chaque agent est bien formé et documenté ici.

## Skills

Une skill se lance en tapant `/<nom>` suivi de ses arguments. Claude peut aussi lancer de lui-même
celles qui le permettent, quand la demande correspond à leur description.

| Skill                 | Quand                                                                        | Exemple                                              | Résultat                                                                                        |
| --------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/quality-gate`       | avant de dire « prêt », avant de sortir une PR du brouillon, après un rebase | `/quality-gate` ou `/quality-gate rapide`            | tableau format, lint, types, tests et couverture, build, commits, secrets, avec durées mesurées |
| `/add-detection-rule` | un signal de fraude échappe au moteur                                        | `/add-detection-rule IBAN annoncé dans une image`    | règle `BCL-*` documentée, tests (fraude attrapée, vraie facture à 0), version du moteur         |
| `/adr-new`            | un choix d'architecture, de sécurité ou d'outillage engage le projet         | `/adr-new Stockage local du registre fournisseurs`   | `docs/adr/NNNN-....md` au statut « Proposé »                                                    |
| `/demo-check`         | après chaque fusion, avant chaque passage devant le jury                     | `/demo-check` ou `/demo-check http://localhost:3104` | GO ou NO-GO daté : pages, API, version du moteur, trois scénarios                               |
| `/passation`          | contexte rempli à 60-80 %, fin de session (lancée par Loth seulement)        | `/passation penser au rebase`                        | état du ticket écrit dans le corps de la PR                                                     |

## Agents

Un agent travaille dans son propre contexte et rend un rapport. On le sollicite en le nommant
(« utilise l'agent security-auditor sur la PR courante ») ou avec `@agent-<nom>`. Tous sont en
lecture seule sur le dépôt.

| Agent              | Quand                                                                                        | Exemple de demande                                                          | Rapport                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `security-auditor` | PR qui touche l'API, le moteur, l'IA, les en-têtes ou les dépendances ; audit avant le pitch | « @agent-security-auditor audite la PR courante »                           | constats par gravité, fichier:ligne, scénario d'attaque, preuve, correction    |
| `fraud-red-team`   | après un changement du moteur ou d'une règle ; recherche de contournements                   | « @agent-fraud-red-team cherche cinq contournements des règles de message » | cas joués sur le vrai moteur local, verdicts obtenus, cas prêts pour le corpus |
| `ux-critic`        | avant de montrer une planche à Loth, avant la démo                                           | « @agent-ux-critic relis l'écran d'analyse en mode sombre »                 | remarques classées (bloquant démo, important, mineur) et propositions          |
| `docs-consistency` | avant de publier un README, une doc, un pitch ou un corps de PR                              | « @agent-docs-consistency vérifie le README »                               | chaque affirmation : vraie, fausse ou invérifiable, avec la commande           |

`security-auditor` et `fraud-red-team` utilisent Opus, `ux-critic` et `docs-consistency`
utilisent Sonnet. `fraud-red-team` peut écrire, mais seulement ses scripts d'essai hors du dépôt.

## Faire évoluer cet outillage

- Modifier un hook ou `settings.json` demande l'accord de Loth (le garde-fou des fichiers protégés
  le rappelle) et un test qui prouve le nouveau comportement.
- Une nouvelle skill ou un nouvel agent : un dossier ou un fichier ici, une ligne dans les tableaux
  ci-dessus ; `claude-config.test.ts` échoue tant que la documentation manque.
