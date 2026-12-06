# Chiffres du pitch et leurs sources

Règle du pitch : un chiffre n'est dit sur scène que s'il figure ici, avec sa source, sa page et la
phrase exacte du document. Chaque chiffre a aussi sa formulation orale, et parfois une formulation à
éviter : un chiffre juste, mal formulé, reste une erreur devant un jury.

- Sources publiques relues le 5 décembre 2026 : texte extrait des PDF officiels, page par page.
- Relues de nouveau le 6 décembre 2026 (#52), PDF téléchargés et texte extrait : l'étude Odoxa
  (diapositives 2, 6, 9, 10, 11 et 14), le communiqué de Cybermalveillance.gouv.fr (page 3) et le
  rapport du FBI IC3 (pages 9, 25 et 26) ; chaque chiffre de A1 à A4, A8 et A9 s'y lit tel qu'écrit
  ici. Le rapport de l'OSMP (A5 à A7) n'a pas pu être rouvert ce jour-là : le site de la Banque de
  France refuse les téléchargements automatisés (HTTP 403). Le rouvrir dans un navigateur.
- Sur le site, l'accueil affiche A1, A2, A3 et A5 (`MARKET_FACTS`, `apps/web/src/content/sources.ts`).
  Depuis #52, A1 à A3 renvoient au PDF de l'étude Odoxa : l'article de presse cité avant ne donnait
  ni le 60 % des PME ni le 41 % du rappel.
- Mesures du produit refaites le 6 décembre 2026 entre 1 h 15 et 1 h 20 (#52), en production
  (`https://bouclier-jet.vercel.app`, moteur 1.2.0, `main` en `6c9030e`) et sur la branche de #52,
  posée sur ce commit ; Node 26.7.0.
- Avant le passage, remesurer la partie B avec les commandes données (voir aussi
  [README.md](README.md), liste de contrôle).

## A. Le marché

### A1. 60 % des PME visées en un an

- **À l'oral** : « 60 % des PME ont subi au moins une tentative de fraude en un an. »
- **Source** : Odoxa pour Allianz Trade, _La fraude en entreprise_, 16 juin 2026, diapositive 6.
  [PDF de l'étude](https://www.odoxa.fr/wp-content/uploads/2026/06/Odoxa-pour-Allianz-Trade-La-fraude-en-entreprise-16-juin-2026.pdf)
- **Texte** : question « Combien de tentatives de fraude votre entreprise a-t-elle subies au cours
  des 12 derniers mois ? » ; « Entreprises ayant déjà subi au moins une tentative de fraude selon la
  taille de l'entreprise » : TPE 25 %, PME 60 %, ETI-GE 85 %. « PME : de 10 à 249 salariés ».
- **Portée** : 315 dirigeants et responsables financiers interrogés par internet du 22 avril au
  4 mai 2026 ; « chaque entreprise est pondérée selon son nombre de salariés et son secteur
  d'activité » (diapositive 2). Toutes tailles confondues : 31 %. La taille du sous-échantillon PME
  n'est pas publiée.

### A2. Le faux RIB, première méthode

- **À l'oral** : « Chez les entreprises visées, la méthode n° 1, c'est le faux fournisseur, le faux
  RIB : 42 %. »
- **Source** : même étude, diapositive 9.
- **Texte** : « Fraude au faux fournisseur (faux RIB) » 42 %, devant « Fraude au faux client »
  41 % et « Fraude au faux président » 12 %.
- **Portée** : entreprises ayant subi au moins une tentative dans les 12 derniers mois, plusieurs
  réponses possibles.
- **À éviter** : « 42 % des fraudes sont des faux RIB ». La base est le nombre d'entreprises visées,
  pas le nombre de fraudes.

### A3. Le rappel du fournisseur, dans 41 % des entreprises seulement

- **À l'oral** : « La parade connue, rappeler le fournisseur, seules 41 % des entreprises l'ont mise
  en place. »
- **Source** : même étude, diapositive 14.
- **Texte** : question « Parmi les dispositifs suivants, lequel/lesquels votre entreprise a-t-elle
  mis en place pour prévenir les fraudes ? » ; « Rappel téléphonique du client ou du fournisseur en
  cas de message de modification de ses coordonnées bancaires » 41 % ; « Aucun dispositif » 16 %.
- **Portée** : toutes les entreprises de l'échantillon, plusieurs réponses possibles. Sur la
  diapositive, « PME : 63 % » et « ETI-GE : 63 % » annotent la ligne du dessus (vérification des
  coordonnées bancaires, 55 %), pas le rappel.
- **À éviter** : « 41 % des PME » ou « 41 % des entreprises visées ». La base est l'ensemble des
  entreprises, toutes tailles confondues.

### A4. Quand une entreprise est visée, la fraude réussit dans 40 % des cas

- **À l'oral** : « Quand une entreprise est visée, dans 40 % des cas au moins une tentative réussit. »
- **Source** : même étude, diapositive 10.
- **Texte** : « 40 % des entreprises ayant subi au moins une tentative de fraude au cours des 12
  derniers mois déclarent qu'au moins une d'entre elles a abouti à une fraude avérée ».
- **Complément** (diapositive 11) : parmi les victimes d'une fraude avérée, « 10 000 € et plus :
  19 % ».

### A5. 516 M€ de fraude par manipulation en France

- **À l'oral** : « En France, la fraude par manipulation, celle où l'on convainc la victime de payer
  elle-même, a atteint 516 millions d'euros en 2025, plus 34 % en un an. »
- **Source** : Banque de France, _Rapport annuel de l'Observatoire de la sécurité des moyens de
  paiement 2025_, septembre 2026, pages 4 et 24.
  [PDF du rapport](https://www.banque-france.fr/system/files/2026-09/Rapport_2025_de_l_OSMP.pdf)
- **Texte**, page 24 : « son évolution s'accélère en 2025 avec une progression de 34 % sur l'année et
  atteint 516 millions d'euros ». Page 4 : « La fraude par manipulation s'accentue, telle que la
  fraude au faux conseiller bancaire, la fraude au Président et la fraude à la substitution d'IBAN
  [...] Cela représente un peu plus de 40 % du montant annuel total de fraude aux moyens de paiement.
  Sa part a doublé en quatre ans. »
- **Portée** : toutes victimes (particuliers surtout), mesurée par un indicateur qui additionne la
  fraude par carte avec authentification forte et la fraude au virement depuis la banque en ligne.
- **À éviter** : « 516 millions d'euros de faux RIB ». Ce montant couvre toute la fraude par
  manipulation, faux conseiller bancaire compris.

### A6. Les entreprises : 640 affaires, 43 M€ déclarés

- **À l'oral** : « Rien que pour les faux ordres de virement contre des entreprises, la police
  judiciaire a été saisie de 640 affaires en 2025, pour 43 millions d'euros. Et ce n'est que ce qui
  est déclaré. »
- **Source** : rapport de l'OSMP 2025, page 26.
- **Texte** : « en 2025, pour les seuls FOVI à l'encontre des personnes morales, la Direction
  nationale de la police judiciaire (DNPJ) a été informée de 640 affaires pour un préjudice total de
  43 millions d'euros, contre 680 affaires en 2024 pour un préjudice total de 36 millions d'euros
  [...] La valeur, quant à elle, augmente de 19 % ». Note 5 : ces cas sont « un échantillon
  représentatif, mais non exhaustif ».
- **Portée** : faux ordres de virement (FOVI), dont les deux modes opératoires principaux sont,
  selon la même page, « la fraude aux coordonnées bancaires (changement de RIB) » et « la fraude au
  président ».

### A7. La vérification du bénéficiaire, obligatoire depuis le 9 octobre 2025

- **À l'oral** : « Depuis le 9 octobre 2025, votre banque vérifie que le nom correspond au compte.
  C'est utile, mais elle ne lit pas l'email, et elle ne couvre pas les virements internationaux. »
- **Source** : rapport de l'OSMP 2025, page 33 (tableau T1, note a).
- **Texte** : « Depuis le 9 octobre 2025, le service de vérification du bénéficiaire a été rendu
  obligatoire par la réglementation européenne [...] Les prestataires de services de paiement
  doivent néanmoins veiller à informer explicitement leurs clients lorsque le service de vérification
  du bénéficiaire n'est pas disponible (par exemple virements internationaux, virements en devises,
  etc.). »
- **À éviter** : « la banque ne vérifie rien ». Elle vérifie le nom ; Bouclier lit ce qu'elle ne
  voit pas.

### A8. Fraudes au virement : plus 170 %, souvent après un piratage de compte

- **À l'oral** : « Cybermalveillance.gouv.fr voit les fraudes au virement bondir de 170 % en 2025,
  souvent après le piratage d'une boîte mail. »
- **Source** : Cybermalveillance.gouv.fr, communiqué du 26 mars 2026 sur son rapport d'activité
  2025, page 3. [PDF du communiqué](https://www.cybermalveillance.gouv.fr/medias/2026/03/CP-RA2026.pdf)
- **Texte** : « Souvent consécutives à un piratage de compte, les fraudes au virement, en constante
  augmentation pour tous les publics depuis des années, s'intensifient (+170%) et se sont étendues à
  des domaines comme la facturation électronique ou la gestion de la paie. »
- **Portée** : demandes d'assistance reçues par le dispositif, tous publics confondus.

### A9. Aux États-Unis : 3 milliards de dollars

- **À l'oral** (questions seulement) : « Aux États-Unis, le FBI a reçu près de 25 000 plaintes pour
  compromission d'email professionnel en 2025, pour plus de 3 milliards de dollars de pertes. »
- **Source** : FBI IC3, _Internet Crime Report 2025_, pages 9, 25 et 26.
  [PDF du rapport](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf)
- **Texte** : page 25, « BEC » : 24 768 plaintes en 2025 ; page 26, « BEC » : 3 046 598 558 $ de
  pertes en 2025 ; page 9, deuxième type de fraude par montant des pertes, derrière l'investissement.

## B. Le produit

Toutes ces mesures se refont en moins d'une minute ; les commandes sont données à la fin.

| Chiffre                                    | Valeur mesurée                                                                                                                      | Source                                         |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Règles déterministes                       | 19 : compte bancaire 4, expéditeur 7, domaine 3, message 5                                                                          | `ruleCatalog()` de `packages/core`             |
| Scénario 01, le faux fournisseur           | Indice 99 / 100, verdict « Stop. Ne payez pas. », 11 signaux                                                                        | API de production                              |
| Scénario 02, la boîte mail piratée         | Indice 73 / 100, verdict Stop, 3 signaux                                                                                            | API de production                              |
| Scénario 03, la vraie facture              | Indice 0 / 100, « Aucun signal majeur détecté. »                                                                                    | API de production                              |
| Durée d'une analyse, réseau compris        | 0,13 à 0,38 s : deux passes sur les trois scénarios, sans relecture IA                                                              | `pnpm smoke`, API de production, flux complet  |
| Durée d'un test de domaine, réseau compris | 0,10 à 0,99 s au premier appel, 0,08 à 0,10 s au second (cache de 5 min)                                                            | API de production, les 7 domaines ci-dessous   |
| Banc de red team                           | 10 contournements : 9 passaient sous le seuil d'arrêt ; aujourd'hui les 10 ont leur verdict attendu, 9 Stop et 1 À vérifier (RT-10) | [red-team.md](../security/red-team.md)         |
| Faux positif sur la vraie facture          | 0 / 100 avant et après les corrections de red team                                                                                  | [red-team.md](../security/red-team.md)         |
| Tests automatisés                          | 466 tests, 28 fichiers, tous verts                                                                                                  | `pnpm test`                                    |
| Données conservées                         | Aucune : pas de base de données, l'analyse est rendue puis oubliée                                                                  | [threat-model.md](../security/threat-model.md) |
| Relecture IA en production                 | Pas encore activée (ticket #21) : le rapport affiche « Revue IA non configurée. »                                                   | champ `meta.reviewerNote` du rapport de l'API  |

Détail du scénario 01 (les 11 signaux, dans l'ordre du flux) : le RIB a changé (critique) ; compte en
Lituanie ; adresse sosie du fournisseur (critique) ; messagerie gratuite ; vos réponses partent
ailleurs ; domaine créé il y a quelques jours (critique) ; aucune protection anti-usurpation ;
annonce d'un nouveau RIB ; pression sur le délai ; on vous dissuade de vérifier ; prétexte
exceptionnel.

Domaines testés en production le 6 décembre 2026 à 1 h 16, notes inchangées depuis le 5 (choix du
domaine de la démo, voir [demo-2-minutes.md](demo-2-minutes.md)) :

| Domaine              | Note | Usurpable | SPF    | DMARC       |
| -------------------- | ---- | --------- | ------ | ----------- |
| impots.gouv.fr       | A    | non       | strict | rejet       |
| banque-france.fr     | A    | non       | strict | quarantaine |
| euratechnologies.com | A    | non       | strict | rejet       |
| example.com          | A    | non       | strict | rejet       |
| cybedefend.com       | C    | oui       | strict | observation |
| iana.org             | C    | oui       | souple | observation |
| github.io            | D    | oui       | strict | aucune      |

Ces notes lisent le DNS public du moment : elles peuvent changer d'un jour à l'autre.

### Remesurer avant le passage

```sh
# Règles
node -e 'import("./packages/core/src/rules/registry.ts").then(m => console.log(m.ruleCatalog().length))'

# Tests
pnpm test

# Pages, API et les trois scénarios en production, avec la durée de chaque analyse
pnpm smoke https://bouclier-jet.vercel.app

# Un test de domaine en production (note, usurpable, SPF, DMARC)
curl -s https://bouclier-jet.vercel.app/api/v1/domains/iana.org

# Une analyse en production : choisir « DÉMO 01 » dans /analyser, puis lire le verdict (anneau,
# « 19 règles évaluées en ... ms, 11 signaux relevés ») et la ligne du moteur au bas du rapport.
```

## C. Formulations à ne jamais employer

| À éviter                                     | Pourquoi                                                     | À dire                                                         |
| -------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------- |
| « Bouclier garantit qu'il n'y a pas fraude » | Le moteur ne voit que le message analysé                     | « Aucun signal majeur détecté », avec la mise en garde         |
| « 516 M€ de faux RIB »                       | Le montant couvre toute la fraude par manipulation           | « 516 M€ de fraude par manipulation »                          |
| « 42 % des fraudes »                         | La base est le nombre d'entreprises visées                   | « 42 % des entreprises visées »                                |
| « La banque ne vérifie rien »                | La vérification du bénéficiaire existe depuis octobre 2025   | « La banque vérifie le nom, pas l'email »                      |
| « Relu par Claude » en démo                  | La relecture IA n'est pas activée en production (ticket #21) | « Une relecture IA s'ajoute en option, sans pouvoir rassurer » |
| « Dix contournements sur dix arrêtés »       | RT-10 finit, comme prévu, en « À vérifier » (red-team.md)    | « Dix sur dix repérés : neuf arrêtés, un à vérifier »          |
| « Une IA qui détecte la fraude »             | Le verdict vient de 19 règles déterministes et explicables   | « Des règles explicables, et l'IA en second lecteur »          |
