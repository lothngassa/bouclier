# Contribuer à Bouclier

Tout changement suit le même cycle. Il n'y a pas d'exception, y compris pour une faute de frappe.

## Le cycle

1. **Un ticket.** Chaque travail part d'un ticket GitHub avec ses critères d'acceptation, son jalon et ses labels (type, zone, priorité).
2. **Une branche.** Nommée `type/numéro-sujet`, par exemple `feat/11-design-system` ou `fix/35-workflow-securite`.
3. **Des commits atomiques, poussés à chaque étape.** Un commit fait une seule chose, passe les tests, et suit les [Conventional Commits](https://www.conventionalcommits.org/fr/) (`feat(ui): …`, `fix(core): …`). Le message dit pourquoi, pas seulement quoi.
4. **Une PR tôt.** Ouverte dès le premier commit, liée au ticket par `Closes #numéro`, complétée au fil de l'eau avec le modèle de PR.
5. **La CI verte.** Format, lint strict, types, tests avec seuils de couverture, build, smoke test des scénarios, recherche de secrets, audit des dépendances.
6. **Fusion par rebase.** Les commits arrivent tels quels sur `main`, dans un historique linéaire. La branche est supprimée.

## Garde-fous locaux

Installés automatiquement par `pnpm install` (lefthook) :

| Moment            | Contrôle                                                                      |
| ----------------- | ----------------------------------------------------------------------------- |
| Avant commit      | Prettier sur les fichiers modifiés, blocage des secrets et fichiers sensibles |
| Message de commit | commitlint (type et zone autorisés)                                           |
| Avant push        | Types et tests de tout le dépôt                                               |

Ces contrôles ne se contournent pas (`--no-verify` est interdit) : s'ils échouent, on corrige la cause.

## Commandes utiles

```bash
pnpm dev            # application web sur http://localhost:3000
pnpm check          # format, lint, types, tests, build
pnpm test:coverage  # tests et couverture du moteur
pnpm smoke <url>    # pages, API et trois scénarios contre une instance
```

## Sécurité

Une vulnérabilité ne se signale pas dans un ticket public : contactez le mainteneur en privé.
