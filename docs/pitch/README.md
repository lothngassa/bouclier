# Pitch de Bouclier

Tout ce qui se dit sur scène, et d'où vient chaque chiffre. Ticket #33 ; la vidéo est préparée pour
le ticket #32.

| Fichier                                          | Pour                                                     | Durée              |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------ |
| [duel-1-minute.md](duel-1-minute.md)             | Le duel : le problème et la solution                     | 1 min              |
| [demo-2-minutes.md](demo-2-minutes.md)           | Le duel : la démo, minutée au geste                      | 2 min              |
| [finale-5-minutes.md](finale-5-minutes.md)       | La finale                                                | 5 min              |
| [questions-jury.md](questions-jury.md)           | Les questions probables et leurs réponses courtes        | 5 min de questions |
| [chiffres-et-sources.md](chiffres-et-sources.md) | Chaque chiffre, sa source, sa page, la phrase exacte     | référence          |
| [video-sous-titres.md](video-sous-titres.md)     | La vidéo muette : découpage plan par plan et sous-titres | 1 min 52 s         |

Règle commune : un chiffre n'est dit que s'il figure dans `chiffres-et-sources.md`.

## Chronométrage en conditions réelles

Les durées des scripts sont des estimations, comptées sur le texte à 150 mots par minute. Le ticket
demande un chronométrage réel : à voix haute, debout, avec les gestes sur la production. Reporter ici
chaque essai, et couper dans le script (chaque fichier dit quoi couper) si un essai dépasse la cible.

| Script             | Mots | Estimation | Cible      | Essai 1 | Essai 2 | Essai 3 |
| ------------------ | ---- | ---------- | ---------- | ------- | ------- | ------- |
| Duel, une minute   | 132  | 53 s       | 55 s       |         |         |         |
| Démo, deux minutes | 220  | 1 min 28 s | 1 min 55 s |         |         |         |
| Finale             | 514  | 3 min 26 s | 4 min 50 s |         |         |         |

Les mots sont comptés sur le « texte d'un seul tenant » de chaque script, nombres et « % » compris.
Les estimations de la démo et de la finale ne comptent que la parole : les gestes et les temps de
réponse s'y ajoutent, d'où l'écart avec la cible.

## Liste de contrôle, le matin du passage

1. **Production** : ouvrir `https://bouclier-jet.vercel.app`, lancer « DÉMO 01 » dans l'atelier,
   vérifier l'anneau à 99, « STOP », « Ne payez pas. » et « 11 signaux relevés ». Si une valeur a
   changé, corriger les scripts avant de répéter.
2. **Libellés** : relus le 6 décembre 2026 après la fusion de l'atelier (#14). À relire après la
   fusion de la page publique (#13, #31), dans [demo-2-minutes.md](demo-2-minutes.md) et
   [duel-1-minute.md](duel-1-minute.md) (section « l'angle mort » de l'accueil).
3. **Domaine de la démo** : le tester en production, relire sa note, adapter les deux phrases du test
   de domaine si elle a changé.
4. **Relecture IA** : si le ticket #21 est fusionné, rechronométrer la démo et dire les lignes
   marquées « si #21 ».
5. **Chiffres du produit** : remesurer avec les commandes de `chiffres-et-sources.md`, partie B. Les
   chiffres du dépôt ne se citent que mesurés le jour même :
   ```sh
   gh pr list --state merged --limit 500 --json number --jq length   # pull requests fusionnées
   git rev-list --count origin/main                                  # commits sur main
   pnpm test                                                         # tests
   ```
6. **Plan B** : la vidéo de démo copiée sur l'ordinateur, ouverte dans un onglet, lisible hors ligne.
7. **Onglets** : atelier vierge, test de domaine vierge, atelier vierge pour la finale, vidéo.
8. **Réseau** : un partage de connexion du téléphone prêt, au cas où le Wi-Fi de la salle tombe.
