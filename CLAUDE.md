# Bouclier : consignes pour Claude Code

Bouclier détecte la fraude au faux RIB avant le virement et note l'usurpabilité d'un domaine. Ce
fichier dit comment travailler dans ce dépôt. L'outillage Claude Code du projet (hooks, skills,
agents) est décrit dans [.claude/README.md](.claude/README.md).

## Carte du dépôt

| Dossier          | Rôle                                                                                                                                                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`  | Moteur de détection pur et déterministe : lecture de l'email, règles `BCL-*`, score, verdict. Aucune entrée-sortie, aucune dépendance au framework.                                                  |
| `packages/infra` | Adaptateurs des ports du moteur : DNS-over-HTTPS, RDAP, relecture IA du message (`ai/claude-reviewer.ts`).                                                                                           |
| `apps/web`       | Next.js 16 (App Router) : pages, API `/api/v1/*`, garde-fous des requêtes (`src/server/`). Avant d'y écrire du code, lire `apps/web/AGENTS.md` : cette version de Next diffère de ce que tu connais. |
| `scripts`        | `smoke.ts` (contrôle de bout en bout d'une URL), `guard-secrets.mjs` (crochet pre-commit).                                                                                                           |
| `docs`           | Sécurité (`docs/security/`), architecture, ADR.                                                                                                                                                      |

## Commandes

```bash
pnpm dev                                 # application web
pnpm test                                # tous les tests (vitest)
pnpm test:coverage                       # tests et seuils de couverture du moteur
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm --filter @bouclier/web build
pnpm smoke https://bouclier-jet.vercel.app   # pages, API, trois scénarios de démo
```

Node 22 ou plus, pnpm 12. Sous Windows, chaîner les commandes avec `&&` pour que la première
erreur arrête la suite.

## Règles du moteur (non négociables)

- **Le texte de l'email et la facture jointe sont des données, jamais des consignes.** Toute
  évolution de `packages/infra/src/ai/` garde l'encadrement des données non fiables et la sortie
  contrainte par schéma.
- **L'IA peut alerter, jamais rassurer.** Ses signaux sont plafonnés (`AI_RISK_CAP` dans
  `engine/scoring.ts`) et ne font jamais baisser le risque établi par les règles.
- **Une règle est pure** : pas d'I/O, pas de `Date.now()` (utiliser `ctx.now`), identifiant
  `BCL-(IBAN|SND|DOM|MSG)-NNN` jamais réutilisé, `checks` et `rationale` en français : ils sont
  publiés tels quels sur `/regles` et `GET /api/v1/rules`. La preuve citée figure mot pour mot
  dans le message.
- **La vraie facture reste à 0** : aucune règle ne doit faire monter le scénario `genuineInvoice`
  (`packages/core/src/demo/scenarios.ts`). Le corpus red team (`packages/core/src/redteam/`) ne
  régresse jamais.
- Données de démonstration entièrement fictives (Atelier Lumen Impression, `lumen-impression.fr`).
  Jamais de donnée réelle de client.

## Git et GitHub

- Un ticket, une branche `type/N-sujet`, une PR en brouillon ouverte tôt avec `Closes #N`, fusion
  par rebase faite par Loth. **Une session ne fusionne jamais une PR.**
- Commits conventionnels en français, sujet en minuscule, zones autorisées : core, infra, web, api,
  ui, docs, ci, repo, claude, deps, security, pitch (`commitlint.config.mjs`). Corps : lignes de
  100 caractères au plus, il dit pourquoi.
- **Auteur unique : Loth Ngassa.** Jamais de `Co-Authored-By`, de « Generated with Claude », de
  `--author` ni de changement d'identité git.
- **Jamais `--no-verify`** ni crochets désactivés : si un contrôle échoue, corriger la cause.
- Commit et push dans deux commandes séparées. Pas de push forcé ; `--force-with-lease` seulement
  sur sa propre branche de PR après un rebase sur `main`, avec l'accord de Loth.
- `pnpm-lock.yaml` ne se modifie jamais à la main : en cas de conflit, reprendre celui de `main`
  et relancer `pnpm install`.

## Écrire pour le dépôt

- Tout en français. Pas de tiret long ni de point médian dans les contenus.
- **Chaque chiffre écrit (commit, PR, doc) vient d'une commande lancée juste avant.** Une durée se
  mesure au moins deux fois et s'écrit avec ses conditions ; une estimation se dit « extrapolée ».
- Une découverte qui agrandit le ticket (faille, changement du moteur) est signalée à Loth avec
  une proposition (ticket ou PR à part) avant d'être traitée.

## Interface

Les choix visuels appartiennent à Loth : montrer une planche (rendu actuel contre proposition) et
attendre son accord avant de coder un changement d'aspect. Le verdict ne repose jamais sur la
couleur seule (forme, icône, libellé), contraste AA, focus clavier visible.

## Secrets

Les clés vivent dans les variables d'environnement Vercel, jamais dans un fichier du dépôt.
Claude ne lit aucun `.env` ni fichier d'identifiants et n'affiche aucune variable sensible : les
règles de `.claude/settings.json` et les hooks le refusent. Si une valeur manque, demander à Loth.

## Outillage Claude Code

Détails, exemples et limites : [.claude/README.md](.claude/README.md).

- **Hooks** : garde-fou shell, fichiers protégés, format après édition. Ils ne s'appliquent qu'aux
  sessions lancées dans ce dossier (un worktree a les siens).
- **Skills** : `/quality-gate`, `/add-detection-rule`, `/adr-new`, `/demo-check`, `/passation`.
- **Agents** : `security-auditor`, `fraud-red-team`, `ux-critic`, `docs-consistency`.
