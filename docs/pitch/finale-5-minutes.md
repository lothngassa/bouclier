# Finale : cinq minutes

La finale dure cinq minutes, suivies de cinq minutes de questions ([questions-jury.md](questions-jury.md)).
Le jury note sur 25 : l'idée, le produit, la démo, le pitch, le design et l'expérience, plus un bonus
« Ship Clean ». Le déroulé donne à chaque critère son moment.

- Durée visée : 4 min 50 s. Le texte compte 514 mots, soit 3 min 26 s à 150 mots par minute ; les
  gestes de la démo et les silences font le reste. Estimation à confirmer au chronomètre.
- Même préparation que la démo du duel ([demo-2-minutes.md](demo-2-minutes.md), « Avant de monter
  sur scène »), avec un onglet de plus : **onglet 3**, l'atelier vierge pour les scénarios 02 et 03.
  Après un verdict, les cartes de démo sont repliées : « Modifier la demande », en haut du rapport,
  les ramène.
- Les lignes marquées **[si #21]** ou **[si #29]** ne se disent que si ces tickets sont fusionnés le
  jour de la finale. Sinon, dire la variante donnée juste après.

## Le déroulé

| Temps     | Partie et critère            | Contenu                                                                |
| --------- | ---------------------------- | ---------------------------------------------------------------------- |
| 0:00 0:20 | Accroche                     | Sophie paie un faux RIB                                                |
| 0:20 1:00 | Le problème (idée)           | Les chiffres : qui est visé, comment, combien                          |
| 1:00 1:25 | L'angle mort (idée)          | Ce que la banque vérifie, ce que personne ne lit                       |
| 1:25 3:20 | Démo (produit, démo, design) | Scénarios 01, 02, 03, puis le test de domaine                          |
| 3:20 4:05 | Pourquoi lui faire confiance | Règles explicables, IA bornée, rien de conservé, red team (Ship Clean) |
| 4:05 4:35 | Et après                     | Ce qui vient, pour qui                                                 |
| 4:35 4:50 | Chute                        | La phrase à retenir                                                    |

## Le script

| Temps     | À dire                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Geste                                                                                                                                                                                                                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0:00 0:20 | « Lundi matin. Sophie, comptable dans une PME, reçoit un mail de son imprimeur : nouvelle banque, nouvel IBAN, facture de 48 000 euros à régler aujourd'hui. Elle paie. L'imprimeur n'a jamais écrit ce mail. Et l'argent est en Lituanie. »                                                                                                                                                                                                                                                                                            | Page publique, en haut. Regard vers le jury.                                                                                                                                                                                                                                                                       |
| 0:20 1:00 | « Ce n'est pas un cas rare. 60 % des PME ont subi une tentative de fraude en un an. Chez les entreprises visées, la méthode numéro un, c'est le faux RIB, et dans 40 % des cas, au moins une tentative réussit. Rien que pour les faux ordres de virement contre des entreprises, la police judiciaire a été saisie de 640 affaires en 2025, pour 43 millions d'euros. Et ce n'est que ce qui est déclaré. Cybermalveillance.gouv.fr voit ces fraudes au virement bondir de 170 %, souvent après le piratage d'une boîte mail. »        | Aucun. Les chiffres se disent lentement, un par phrase.                                                                                                                                                                                                                                                            |
| 1:00 1:25 | « Depuis octobre 2025, votre banque vérifie que le nom correspond au compte. C'est utile. Mais elle ne lit pas l'email, elle ne sait pas que ce n'est pas le compte que vous payez d'habitude, et elle ne couvre pas les virements internationaux. La parade connue, rappeler le fournisseur, seules 41 % des entreprises l'appliquent. Et si l'on rappelle le numéro écrit dans le mail, on appelle le fraudeur. »                                                                                                                     | Faire défiler jusqu'à la section « l'angle mort », si la page publique la montre.                                                                                                                                                                                                                                  |
| 1:25 1:35 | « Bouclier lit ce que personne ne lit. Voici le mail de Sophie. »                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Onglet 1, l'atelier. Clic sur « DÉMO 01, Le faux fournisseur », puis « Analyser la demande ».                                                                                                                                                                                                                      |
| 1:35 2:15 | « Stop. Ne payez pas. 99 sur 100, onze signaux, chacun surligné dans le mail. L'adresse : un L à la place du I. Un domaine créé il y a quelques jours, sans protection. Des réponses détournées vers Gmail. Un compte en Lituanie, qui n'est pas le RIB habituel. Et une phrase : merci de ne pas appeler nos bureaux. Bouclier dit quoi faire : ne rien payer, appeler le numéro de votre fichier. »                                                                                                                                   | Le verdict : bouclier « STOP », anneau 99, les quatre contrôles. Clic sur le contrôle « Expéditeur » : « Le domaine sosie, à la loupe », « Le RIB a changé » à côté, « Âge du domaine expéditeur » dessous. Descendre jusqu'à « L'email, annoté ». Touche Début : « Que faire maintenant », juste sous le verdict. |
| 2:15 2:45 | « Plus vicieux : la vraie boîte mail du fournisseur est piratée. Bon domaine, dix ans d'âge, protégé. Rien à reprocher à l'expéditeur. Bouclier dit quand même stop : 73. Parce que ce RIB n'est pas celui que vous payez, et que la banque a changé. »                                                                                                                                                                                                                                                                                 | Onglet 3. Clic sur « DÉMO 02, La boîte mail piratée », « Analyser la demande ». Le verdict suffit : à droite, « Expéditeur » et « Domaine » disent « conforme », « Compte bancaire » « 2 signaux ». Le détail, « Domaine créé il y a 10 ans », est dans le « Journal des vérifications », au bas du rapport.       |
| 2:45 2:55 | « Et la vraie facture du même fournisseur ? Zéro. Aucun signal majeur. Pas de fausse alerte. »                                                                                                                                                                                                                                                                                                                                                                                                                                          | Clic sur « Modifier la demande », puis « DÉMO 03, La vraie facture », « Analyser la demande ». Montrer l'anneau à 0, « Aucun signal majeur détecté. » et la mise en garde dessous.                                                                                                                                 |
| 2:55 3:20 | « Dernière question : un fraudeur peut-il écrire en votre nom ? Donnez-moi le domaine de votre entreprise. [...] Voilà sa note, ce que voit un fraudeur, et l'enregistrement exact à transmettre à votre prestataire. »                                                                                                                                                                                                                                                                                                                 | Onglet 2. Taper le domaine donné par le jury (repli : `iana.org`), Entrée. Montrer la note, puis le correctif et « Copier le correctif ».                                                                                                                                                                          |
| 3:20 4:05 | « Pourquoi lui faire confiance ? Le verdict vient de dix-neuf règles explicables : chaque signal dit ce qu'il a vu, où, et pourquoi c'est grave. Une IA peut relire le message en second lecteur : elle peut ajouter une alerte, jamais en retirer une. Rien n'est conservé. Et nous avons attaqué notre propre moteur : dix contournements écrits pour le tromper. Neuf passaient. Aujourd'hui, les dix sont repérés, et la vraie facture reste à zéro. Modèle de menaces, tests, intégration continue : tout est public sur GitHub. » | Retour à la page publique, ou sur le dépôt GitHub si le jury le demande.                                                                                                                                                                                                                                           |
| 4:05 4:35 | « Et après ? Bouclier retiendra l'IBAN de chaque fournisseur, dans le navigateur de l'entreprise, sans serveur : tout écart deviendra critique. Puis viendra la lecture directe dans la messagerie, avant même d'ouvrir le mail. Pour les PME, et pour les experts-comptables qui les accompagnent. »                                                                                                                                                                                                                                   | Aucun.                                                                                                                                                                                                                                                                                                             |
| 4:35 4:50 | « Votre banque vérifie le nom. Bouclier lit le mail. Un second regard sur chaque RIB, avant le virement. »                                                                                                                                                                                                                                                                                                                                                                                                                              | Page publique, en haut. Fin.                                                                                                                                                                                                                                                                                       |

### Lignes conditionnelles

- **[si #21]**, à la place de « Une IA peut relire le message en second lecteur » : « Claude relit
  chaque message en second lecteur ». Rechronométrer alors la démo : la relecture ajoute du temps
  d'attente, borné à 45 secondes par le code.
- **[si #29]**, à ajouter après « tout est public sur GitHub » : « et le dépôt a été passé au scanner
  de CybeDefend ». Ne citer un résultat chiffré du scan que s'il figure dans le rapport du ticket #29.

## Le texte d'un seul tenant, pour répéter

> Lundi matin. Sophie, comptable dans une PME, reçoit un mail de son imprimeur : nouvelle banque,
> nouvel IBAN, facture de 48 000 euros à régler aujourd'hui. Elle paie. L'imprimeur n'a jamais écrit
> ce mail. Et l'argent est en Lituanie.
>
> Ce n'est pas un cas rare. 60 % des PME ont subi une tentative de fraude en un an. Chez les
> entreprises visées, la méthode numéro un, c'est le faux RIB, et dans 40 % des cas, au moins une
> tentative réussit. Rien que pour les faux ordres de virement contre des entreprises, la police
> judiciaire a été saisie de 640 affaires en 2025, pour 43 millions d'euros. Et ce n'est que ce qui est
> déclaré. Cybermalveillance.gouv.fr voit ces fraudes au virement bondir de 170 %, souvent après le
> piratage d'une boîte mail.
>
> Depuis octobre 2025, votre banque vérifie que le nom correspond au compte. C'est utile. Mais elle ne
> lit pas l'email, elle ne sait pas que ce n'est pas le compte que vous payez d'habitude, et elle ne
> couvre pas les virements internationaux. La parade connue, rappeler le fournisseur, seules 41 % des
> entreprises l'appliquent. Et si l'on rappelle le numéro écrit dans le mail, on appelle le fraudeur.
>
> Bouclier lit ce que personne ne lit. Voici le mail de Sophie.
>
> Stop. Ne payez pas. 99 sur 100, onze signaux, chacun surligné dans le mail. L'adresse : un L à la
> place du I. Un domaine créé il y a quelques jours, sans protection. Des réponses détournées vers
> Gmail. Un compte en Lituanie, qui n'est pas le RIB habituel. Et une phrase : merci de ne pas appeler
> nos bureaux. Bouclier dit quoi faire : ne rien payer, appeler le numéro de votre fichier.
>
> Plus vicieux : la vraie boîte mail du fournisseur est piratée. Bon domaine, dix ans d'âge, protégé.
> Rien à reprocher à l'expéditeur. Bouclier dit quand même stop : 73. Parce que ce RIB n'est pas celui
> que vous payez, et que la banque a changé.
>
> Et la vraie facture du même fournisseur ? Zéro. Aucun signal majeur. Pas de fausse alerte.
>
> Dernière question : un fraudeur peut-il écrire en votre nom ? Donnez-moi le domaine de votre
> entreprise. Voilà sa note, ce que voit un fraudeur, et l'enregistrement exact à transmettre à votre
> prestataire.
>
> Pourquoi lui faire confiance ? Le verdict vient de dix-neuf règles explicables : chaque signal dit
> ce qu'il a vu, où, et pourquoi c'est grave. Une IA peut relire le message en second lecteur : elle
> peut ajouter une alerte, jamais en retirer une. Rien n'est conservé. Et nous avons attaqué notre
> propre moteur : dix contournements écrits pour le tromper. Neuf passaient. Aujourd'hui, les dix
> sont repérés, et la vraie facture reste à zéro. Modèle de menaces, tests, intégration continue : tout est public
> sur GitHub.
>
> Et après ? Bouclier retiendra l'IBAN de chaque fournisseur, dans le navigateur de l'entreprise, sans
> serveur : tout écart deviendra critique. Puis viendra la lecture directe dans la messagerie, avant
> même d'ouvrir le mail. Pour les PME, et pour les experts-comptables qui les accompagnent.
>
> Votre banque vérifie le nom. Bouclier lit le mail. Un second regard sur chaque RIB, avant le
> virement.

## Si le temps file

À couper dans cet ordre, sans rien changer au reste :

1. « Cybermalveillance.gouv.fr voit ces fraudes au virement bondir de 170 %, souvent après le
   piratage d'une boîte mail. » (7 s)
2. « Puis viendra la lecture directe dans la messagerie, avant même d'ouvrir le mail. » (5 s)
3. « Et si l'on rappelle le numéro écrit dans le mail, on appelle le fraudeur. » (4 s)
4. En dernier recours, le scénario 03 se dit sans le montrer : « La vraie facture du même
   fournisseur sort à zéro. » (gain : 5 s de gestes)

## Les chiffres dits, et d'où ils viennent

| Dit sur scène                                               | Source ([chiffres-et-sources.md](chiffres-et-sources.md))                                                              |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 48 000 euros, l'argent en Lituanie                          | Scénario 01, fictif : facture de 48 320 €, IBAN `LT66`                                                                 |
| 60 % des PME, tentative en un an                            | A1, Odoxa pour Allianz Trade, diapositive 6                                                                            |
| Faux RIB, méthode numéro un                                 | A2, même étude, diapositive 9                                                                                          |
| 40 % des cas, au moins une tentative réussit                | A4, même étude, diapositive 10                                                                                         |
| 640 affaires, 43 millions d'euros en 2025                   | A6, rapport de l'OSMP 2025, page 26                                                                                    |
| Plus 170 %, souvent après un piratage                       | A8, Cybermalveillance.gouv.fr, communiqué du 26 mars 2026, page 3                                                      |
| Vérification du nom depuis octobre 2025, hors international | A7, rapport de l'OSMP 2025, page 33                                                                                    |
| 41 % rappellent le fournisseur                              | A3, Odoxa, diapositive 14                                                                                              |
| 99 sur 100, onze signaux                                    | B, scénario 01 en production                                                                                           |
| Dix ans d'âge, 73                                           | B, scénario 02 en production (« Domaine créé il y a 10 ans », indice 73)                                               |
| Zéro                                                        | B, scénario 03 en production                                                                                           |
| Dix-neuf règles                                             | B, `ruleCatalog()`                                                                                                     |
| Dix contournements, neuf passaient, les dix repérés         | B, [red-team.md](../security/red-team.md) : neuf arrêtés, un « À vérifier » comme prévu (RT-10)                        |
| Jamais en retirer une                                       | `packages/core/src/engine/scoring.ts` : risque de l'IA plafonné à 0,5, et combiné sans jamais réduire celui des règles |

## Ce qui ne se dit pas en finale

- Aucun montant, client ou chiffre d'affaires prévisionnel : rien ne les source aujourd'hui.
- « 516 M€ » : vrai, mais il couvre surtout la fraude au faux conseiller bancaire chez les
  particuliers. Le garder pour une question sur la taille du problème (fiche A5).
- Le registre des fournisseurs (#42) et la lecture dans la messagerie se disent au futur : ils ne sont
  pas livrés.
