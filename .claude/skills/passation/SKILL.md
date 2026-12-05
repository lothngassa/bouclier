---
name: passation
description: "Écrit l'état du ticket en cours dans le corps de sa PR pour qu'une nouvelle session reprenne sans rien perdre. Lancée par Loth quand le contexte atteint 60 à 80 %, ou en fin de session."
disable-model-invocation: true
argument-hint: "[point à souligner]"
---

# Passation

Loth a tapé `/passation`. But : qu'une nouvelle session reprenne exactement où on en est, sans
relire toute la conversation. La passation vit dans la PR du ticket (règle 11 du plan des
sessions parallèles) : elle reste visible de Loth et de la session suivante.

Point à souligner (peut être vide) : $ARGUMENTS

## Quand l'utiliser

Seulement sur demande de Loth : contexte rempli à 60-80 %, fin de session, changement de modèle.

## Étapes

1. **Relever l'état**, par des commandes, pas de mémoire :
   - `git branch --show-current`, `git status --short`, `git log --oneline origin/main..HEAD` ;
   - `gh pr view --json number,url,isDraft,body` et `gh pr checks` ;
   - l'heure : `date "+%Y-%m-%d %H:%M"` ;
   - s'il n'y a pas encore de PR, demander à Loth s'il faut l'ouvrir en brouillon.
2. **Rédiger la section** (3 500 caractères au plus, aucun secret, aucune adresse e-mail) :

   ```markdown
   ## Passation (AAAA-MM-JJ HH:MM)

   **Où on en est** : ticket, étape, ce qui marche.
   **Fait** : 3 à 6 points, avec les commits.
   **Décisions de Loth** : seulement ce que Loth a dit lui-même.
   **Questions ouvertes** : numérotées, mot pour mot.
   **Non commité** : fichiers, ou « rien ».
   **Prochaine étape** : une ou deux phrases, et si elle attend l'accord de Loth.
   **Pièges** : refus des garde-fous, erreurs déjà faites, points à surveiller.
   ```

3. **Mettre à jour la PR.** Remplacer la section « Passation » précédente s'il y en a une, sans
   toucher au reste du corps. Écrire le corps complet dans un fichier temporaire hors du dépôt,
   puis `gh pr edit <numéro> --body-file <fichier>`. Ne rien commiter.
4. **Dire à Loth**, en trois lignes au plus : le lien de la PR ; « Pour continuer : nouvelle
   session lancée depuis le même dossier que celle-ci, colle la fiche de la session et ajoute :
   reprends depuis la passation de la PR #N » ; le modèle conseillé s'il change.
