# Contribuer à Bouclier

Tout changement suit le même cycle. Il n'y a pas d'exception, y compris pour une faute de frappe.

## Installer

Prérequis : Node.js 22 (voir `.nvmrc`) et pnpm 12, la version fixée par le champ `packageManager` de `package.json`.

```bash
corepack enable
pnpm install
pnpm dev            # application web sur http://localhost:3000
```

`pnpm install` installe aussi les crochets Git locaux. Sans clé d'API, le moteur tourne sur ses règles seules ; pour activer la relecture par Claude, mettez `ANTHROPIC_API_KEY` dans `apps/web/.env.local`. Les fichiers `.env*` ne sont jamais commités.

## Le cycle

1. **Un ticket.** Chaque travail part d'un ticket GitHub avec ses critères d'acceptation, son jalon et ses labels (type, zone, priorité). Des modèles existent pour un bogue, une fonctionnalité et une règle de détection.
2. **Une branche.** Nommée `type/numéro-sujet`, par exemple `feat/11-design-system` ou `fix/35-workflow-securite`.
3. **Des commits atomiques, poussés à chaque étape.** Un commit fait une seule chose, passe les tests, et suit les [Conventional Commits](https://www.conventionalcommits.org/fr/) (`feat(ui): …`, `fix(core): …`). Le message dit pourquoi, pas seulement quoi.
4. **Une PR tôt.** Ouverte dès le premier commit, liée au ticket par `Closes #numéro`, complétée au fil de l'eau avec le modèle de PR.
5. **La CI verte.** Le contrôle « Format, lint, types, tests, build » est obligatoire pour fusionner ; il se termine par un smoke test sur le build de production. Le workflow Sécurité tourne à côté : recherche de secrets, audit des dépendances, CodeQL.
6. **Fusion par rebase.** Les commits arrivent tels quels sur `main`, dans un historique linéaire. La branche est supprimée.

## Les messages de commit

Le crochet `commit-msg` fait appliquer la convention par commitlint :

- **Type** : `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `chore`, `ci`, `build`, `style` ou `revert`.
- **Zone**, entre parenthèses : `core`, `infra`, `web`, `api`, `ui`, `docs`, `ci`, `repo`, `claude`, `deps`, `security` ou `pitch`.
- **Sujet** en français, sans majuscule au début ni point final ; en-tête et lignes du corps de 100 caractères au plus.
- **Corps** : le pourquoi, et une ligne `Refs #numéro` vers le ticket.

```text
fix(core): l'IA ne peut plus effacer les signaux du texte

Quand l'IA relisait le message, les règles du texte ne tournaient pas. Un email piégé qui
obtenait de l'IA « aucun signal » faisait donc tomber RT-09 de stop (55) à clear (0).

Refs #25
```

Un chiffre écrit dans un commit, une PR ou un document vient d'une commande lancée juste avant, jamais de mémoire.

## Garde-fous locaux

Installés automatiquement par `pnpm install` (lefthook) :

| Moment            | Contrôle                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| Avant commit      | Prettier vérifie les fichiers indexés ; blocage des secrets et des fichiers sensibles              |
| Message de commit | commitlint (type, zone, sujet, longueur), y compris depuis un worktree dont le chemin a une espace |
| Avant push        | Types et tests de tout le dépôt                                                                    |

Ces contrôles ne se contournent pas (`--no-verify` est interdit) : s'ils échouent, on corrige la cause.

## Commandes utiles

```bash
pnpm dev            # application web sur http://localhost:3000
pnpm check          # format, lint, types, tests, build
pnpm format         # formate tout le dépôt avec Prettier
pnpm test:coverage  # tests et couverture du moteur
pnpm smoke <url>    # pages, API et trois scénarios contre une instance
```

## Ajouter une règle de détection

Une règle est une fonction pure : elle lit le contexte de l'analyse et renvoie un constat, ou rien. Le reste est automatique.

1. **Ouvrir un ticket** avec le modèle « Règle de détection » : le signal de fraude, un exemple anonymisé, le risque de faux positifs.
2. **Écrire la règle** dans le fichier de sa famille, `packages/core/src/rules/<famille>.rules.ts` (`iban`, `sender`, `domain` ou `message`), puis l'ajouter au tableau exporté en fin de fichier. Elle porte un identifiant `BCL-<FAMILLE>-<NNN>` unique (le registre refuse les doublons au démarrage), un nom, ce qu'elle vérifie (`checks`), la fraude qu'elle déjoue (`rationale`), sa gravité maximale et son étape.
3. **Choisir son poids** à partir des poids de référence (`WEIGHT` dans `rule.ts` : critique 0,6, élevé 0,35, moyen 0,15, faible 0,05) ; s'en écarter se justifie dans la PR. La règle cite si possible le passage exact du message (`evidence`), que l'interface surligne.
4. **La tester** : un cas qui la déclenche, un cas qui ne la déclenche pas, et `pnpm test` pour vérifier que les trois scénarios de démonstration et le banc red team rendent toujours leur verdict.
5. **Monter la version du moteur** si les verdicts peuvent changer : `ENGINE_VERSION` dans `packages/core/src/engine/pipeline.ts` et `version` dans `packages/core/package.json`, puis une entrée dans le [CHANGELOG](CHANGELOG.md) et une ligne dans le tableau des règles du [README](README.md).

La règle apparaît alors d'elle-même dans le catalogue `/regles` et dans `GET /api/v1/rules`, tous deux générés depuis le registre. Pourquoi le score combine les poids ainsi : [ADR-0004](docs/adr/0004-score-noisy-or.md).

## Documenter une décision

Un choix qui engage le produit sur la durée (une dépendance structurante, une frontière entre paquets, un rôle confié à l'IA) se consigne dans une ADR, dans la même PR que le code : voir [docs/adr](docs/adr/README.md). L'architecture d'ensemble est décrite dans [docs/architecture](docs/architecture/README.md) ; un diagramme qui ne correspond plus au code se corrige dans la PR qui change le code.

## Données

Aucune donnée réelle d'entreprise dans le dépôt, les tickets ou les PR : ni vrai email, ni vrai IBAN, ni vrai domaine accusé. Les exemples utilisent le fournisseur fictif de la démonstration (Atelier Lumen Impression, `lumen-impression.fr`) ou des données inventées.

## Sécurité

Une vulnérabilité ne se signale pas dans un ticket public : suivez la [politique de sécurité](SECURITY.md), qui passe par le signalement privé de GitHub.
