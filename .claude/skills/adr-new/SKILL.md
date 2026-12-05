---
name: adr-new
description: "Rédige un nouvel ADR (Architecture Decision Record) dans docs/adr : numéro suivant, contexte, décision, conséquences, options écartées, preuves tirées du code, statut « Proposé » tant que Loth n'a pas tranché. À utiliser quand un choix d'architecture, de sécurité ou d'outillage engage le projet."
argument-hint: "<titre de la décision>"
---

# Nouvel ADR

Décision à consigner : $ARGUMENTS

## Quand l'utiliser

Quand un choix sera difficile à défaire ou devra être justifié devant un relecteur : frontière
entre moteur et adaptateurs, place de l'IA dans le verdict, stockage, dépendance nouvelle, mesure
de sécurité. Pas pour un détail d'implémentation : un commentaire suffit.

## Étapes

1. **Inventaire.** `ls docs/adr`. Le numéro est le plus grand existant plus un, sur quatre
   chiffres (`0005`). Si un ADR traite déjà le sujet, proposer de le compléter ou de le remplacer
   (statut « Remplacé par ADR-NNNN ») plutôt que d'en ouvrir un second.
2. **Forme.** Reprendre la structure de l'ADR le plus récent du dossier : la cohérence entre ADR
   prime sur le gabarit ci-dessous, qui ne sert que si le dossier est vide.
3. **Faits.** Chaque affirmation renvoie au code (`chemin:ligne`) ; chaque chiffre vient d'une
   commande lancée juste avant. Les options écartées sont décrites honnêtement, avec ce qu'elles
   auraient apporté.
4. **Fichier** `docs/adr/NNNN-sujet-en-kebab-case.md` :

   ```markdown
   # ADR-NNNN : Titre de la décision

   - Statut : Proposé
   - Date : AAAA-MM-JJ
   - Ticket : #N

   ## Contexte

   Le problème, les contraintes, ce qui oblige à choisir maintenant.

   ## Décision

   Ce qui est décidé, en une phrase, puis le détail.

   ## Conséquences

   Ce que la décision apporte, ce qu'elle coûte, les risques acceptés.

   ## Options écartées

   Chaque option, et pourquoi elle n'a pas été retenue.

   ## Preuves

   Fichiers, tests et commandes qui montrent la décision appliquée.
   ```

5. **Statut.** L'ADR reste « Proposé » : seul Loth le passe à « Accepté ».
6. **Liens.** Le code qui applique la décision la cite (« ADR-NNNN » en commentaire, comme
   `packages/infra/src/ai/claude-reviewer.ts` cite l'ADR-0003) ; ajouter l'ADR à l'index du
   dossier s'il en existe un.
7. **Commit** `docs(<zone>): ADR-NNNN, <titre>`, la zone étant la partie concernée (core, infra,
   web, security...) ou `docs`.
