# Journal des modifications

Les changements notables de Bouclier, du plus récent au plus ancien. Le format s'inspire de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

Les versions sont celles du moteur de détection (`ENGINE_VERSION` dans [`packages/core/src/engine/pipeline.ts`](packages/core/src/engine/pipeline.ts)), affichées en pied de page du site et dans chaque rapport. L'application est déployée à chaque fusion sur `main` : chaque entrée est rangée sous la version du moteur en production au moment de sa fusion, avec son ticket, sa pull request et ses commits.

## [1.2.1] : 6 décembre 2026, page publique, tests de bout en bout et audit CybeDefend

Moteur 1.2.1 (ticket #76) : correctif de lecture de l'email original, sans changement de règle ni de score.

### Sécurité

- L'email original est lu comme l'affiche le client mail : toutes les parties texte et HTML d'un message en plusieurs parties, seuls les vrais blocs `style` et `script` retirés, un jeu de caractères inconnu décodé en UTF-8. Un fraudeur ne peut plus cacher le nouveau RIB à l'analyse ; cinq tests de preuve. Ticket #72, PR #73.
- Actions GitHub épinglées par l'empreinte de leur commit, `persist-credentials: false` sur chaque `checkout`. Ticket #70, PR #74.
- Audit CybeDefend en deux passes : « SHIP, 14 à corriger », puis SHIP sans constat bloquant après les deux correctifs ci-dessus ([rapport](docs/security/cybedefend.md)). Ticket #29, PR #75.

### Ajouté

- Page publique sur « / » : vidéo de démo sous-titrée, lisible sans son (112 s), preuves vérifiables dont les chiffres sont calculés au build, équipe. Tickets #31 et #32, PR #77.
- Accueil et page publique dans le design system : l'email réel et son verdict en héros, calculés par le moteur au build, indicateurs du marché sourcés, tableau de couverture. Ticket #13, PR #69.
- Atelier d'analyse dans le langage de la Vue d'ensemble. Ticket #14, PR #64.
- Test de domaine dans le design system : note de A à F et correctifs à copier. Ticket #17, PR #59.
- Tests de bout en bout Playwright et contrôle axe-core (WCAG 2.2 AA) dans la CI, thèmes clair et sombre ; toute violation critique ou sérieuse bloque la fusion. Ticket #28, PR #66 et #71.
- Captures de la production dans le README. Ticket #23, PR #65.
- Pitch : libellés et gestes de la démo recalés sur l'atelier livré. Ticket #34, PR #67.

### Corrigé

- L'arc de l'anneau de score s'arrête au score, même sous 69. Ticket #60, PR #61.
- Une règle ouverte depuis un rapport est mise en évidence ; sources de la page d'urgence corrigées. Ticket #18, PR #63.
- Chiffres de l'accueil rattachés à l'étude qui les donne. Ticket #52, PR #68.
- Bouton « Copier » de chaque correctif placé dans son `dd`. Ticket #28, PR #71.

## [1.2.0] : 5 décembre 2026, durcissement de sécurité

Ticket #25, PR #48. Chaque mesure est reliée à sa preuve dans le [modèle de menaces](docs/security/threat-model.md).

### Sécurité

- L'IA ne peut plus effacer les signaux du texte : les règles du message tournent toujours, avant elle, et elle ne peut qu'ajouter des constats (`c133813`).
- Une IA muette ne fait plus taire l'alerte de la facture jointe : la facture ne compte comme lue que si l'IA en tire un IBAN (`fc30014`).
- Un résumé de l'IA qui contredit le verdict est écarté au profit du résumé déterministe (`e213cd3`).
- L'email ne peut plus refermer le bloc de données non fiables du prompt (`ed15700`) ; tout le contexte transmis à l'IA passe par le filtre, en temps linéaire (`8e036fa`).
- Relecture par l'IA bornée à 45 secondes, relance comprise (`2c42912`).
- Lecture des emails piégés en temps linéaire : un email original de 200 000 caractères ne bloque plus l'analyse (`b84f4d1`).
- Entités HTML d'un email décodées une seule fois (`dd56c1d`).
- `POST /api/v1/analyses` exige un corps JSON de 4,5 Mo au plus (`279f956`) ; un domaine mal encodé est refusé en 422 au lieu de 500 (`e51eda7`).
- En-tête Content-Security-Policy sur toutes les routes (`290680b`).

### Documentation

- Modèle de menaces STRIDE, une preuve par mesure (`f98033e`).
- Politique de signalement des vulnérabilités, [SECURITY.md](SECURITY.md) (`96b8a1d`).

### Ajouté

Tickets #11, #22, #33 et #23, PR #49, #54, #50 et #51, fusionnées sous le moteur 1.2.0 :

- Design system reproduit des quatre maquettes de référence : couleurs mesurées au pixel, thèmes clair et sombre, polices Geist et IBM Plex Mono, page `/design` (`185ac20`) ; cadre de l'application, barre latérale sur ordinateur et onglets sur téléphone (`81816c0`) ; écran Vue d'ensemble (`96ab5e8`) ; pages existantes dans ce cadre, adresses et texte inchangés ; page 404 en français (`3473522`). PR #49, 24 commits de `7e011bb` à `3473522`.
- Outillage Claude Code du dépôt : `CLAUDE.md`, hooks testés (garde-fou shell, fichiers protégés, format après édition), skills et agents du projet. PR #54, 7 commits de `6497e26` à `a28b513`.
- Pitch : scripts du duel, de la démo et de la finale, questions probables du jury, chiffres vérifiés dans leurs sources, découpage et sous-titres de la vidéo. PR #50, 8 commits de `0fede07` à `f27319b`.
- README qui présente le produit, chaque affirmation reliée au code ; architecture C4 en Mermaid ; décisions d'architecture ADR-0001 à ADR-0004 ; ce journal ; guide de contribution complété ; licence MIT. PR #51.

### Corrigé

Tickets #11, #56 et #55, PR #49, #58 et #57 :

- Un formulaire envoyé vide est refusé (422, message en français) au lieu de recevoir « Aucun signal majeur détecté » (`66459ae`).
- Hors ligne, l'atelier affiche « Connexion impossible. Réessayez. » au lieu de « Failed to fetch » (`1950292`).
- Le résumé du verdict garde les sigles et les noms propres : « le RIB a changé », « compte en Lituanie » (`18c62ae`).
- L'âge d'un domaine de démonstration ne varie plus d'un jour selon la milliseconde de l'analyse (`c892940`).

## [1.1.0] : 5 décembre 2026, red team

Ticket #26, PR #44 : dix emails de fraude écrits pour passer sous les règles, puis le moteur corrigé jusqu'à ce que chacun soit détecté. Résultats avant et après dans le [rapport du red team](docs/security/red-team.md).

### Ajouté

- Règle `BCL-SND-007` : fausse adresse dans le nom affiché (`fa631f9`).
- Règle `BCL-MSG-005` : facture jointe non lue sans relecture par l'IA (`e224cf0`).
- Lecture d'un RIB français écrit en clair, clé vérifiée, converti en IBAN (`33ea201`).
- Domaines à lettres étrangères lus et comparés au fournisseur (`b935fcc`).
- Domaine du fournisseur glissé en sous-domaine reconnu comme sosie (`a624a81`).
- Adresse de réponse sosie du fournisseur signalée comme critique (`cbfaf51`).
- Vocabulaire élargi des règles du message (`ef5891b`).
- Corpus red team et banc de tests complet (`18847df`, `c05d236`), rapport (`ec49884`).

### Corrigé

- IBAN déguisé par des tirets, des espaces insécables ou des caractères invisibles (`ef13435`).
- Règles du message insensibles aux caractères invisibles et aux apostrophes courbes (`5f4dc69`).
- L'adresse réelle de l'expéditeur est lue, et non celle écrite dans le nom affiché (`d58de2f`).

### Modifié

Ticket #45, PR #46 et #47, fusionnées sous le moteur 1.1.0 :

- Le verdict favorable devient « Aucun signal majeur détecté », toujours accompagné de la mention « Ce résultat ne garantit pas l'absence de fraude », au lieu de « Payable » (`43d32d0`, `a1afc88`).
- Le smoke test de production se déclenche dès que Vercel signale la mise en ligne : statut de commit « Vercel » sur `main`, ou `repository_dispatch` (`57660ab`, `e6c1d7f`).
- Le crochet `commit-msg` fonctionne depuis un worktree dont le chemin contient une espace (`553012e`).

## [1.0.0] : 5 décembre 2026, fondations

Jalon M1, tickets #5 à #10.

### Ajouté

- Monorepo pnpm et Turborepo, TypeScript strict ; moteur de détection hexagonal, 17 règles et score noisy-OR ; adaptateurs DNS-over-HTTPS, RDAP et relecture du message par Claude (#5, #6, #7, `3d162f6`). Il remplace le premier prototype, une application Next.js seule (`449865e`).
- Lint strict typé, CI, audit de sécurité et modèles de tickets (#8, `225556d`).
- API v1 en flux NDJSON et première interface d'analyse (#10, `e4b8712`).
- Déploiement Vercel du monorepo et smoke test automatique de la production (#19, PR #41).
- Guide de contribution, du ticket à la fusion (#37, `126a0f6`).

### Corrigé

- Conversion HTML des emails en temps linéaire, contre un déni de service par expression régulière (#9, `99d28f9`).
- Workflow Sécurité vert sur `main` et Dependabot cadré (#35, PR #36).

### Modifié

- Fusion par rebase imposée sur `main`, pour un historique linéaire (#37, PR #39).
- Tailwind CSS 4.3.5 et plugin Prettier 0.8.1 (#38, PR #40).

[Non publié]: https://github.com/lothngassa/bouclier/commits/main
[1.2.1]: https://github.com/lothngassa/bouclier/issues/76
[1.2.0]: https://github.com/lothngassa/bouclier/pull/48
[1.1.0]: https://github.com/lothngassa/bouclier/pull/44
[1.0.0]: https://github.com/lothngassa/bouclier/commit/3d162f6
