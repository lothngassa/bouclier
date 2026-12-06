# Duel : une minute, le problème et la solution

Le duel dure trois minutes : cette minute de parole, puis la démo de deux minutes
([demo-2-minutes.md](demo-2-minutes.md)). Le jury doit en sortir avec une seule idée : **Bouclier lit
l'email que la banque ne lit pas, avant le virement.**

- Durée visée : 55 secondes, pour garder 5 secondes de marge.
- Débit : environ 150 mots par minute, posé. Le texte compte 132 mots, soit 53 secondes à ce débit ;
  les silences font le reste. Estimation à confirmer au chronomètre, à voix haute.
- À l'écran pendant la minute : la page publique de Bouclier, en haut de page. Un seul geste.
- Chaque chiffre renvoie à [chiffres-et-sources.md](chiffres-et-sources.md).

## Le script

| Temps     | À dire                                                                                                                                                                                                                                                            | Geste                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 0:00 0:14 | « Lundi matin. Sophie, comptable dans une PME, reçoit un mail de son imprimeur : nouvelle banque, nouvel IBAN, facture de 48 000 euros à régler aujourd'hui. Elle paie. L'imprimeur n'a jamais écrit ce mail. »                                                   | Page publique en haut. Regard vers le jury, pas vers l'écran.                      |
| 0:14 0:30 | « 60 % des PME ont subi une tentative de fraude en un an. Chez les entreprises visées, la méthode numéro un, c'est le faux RIB. Et la parade connue, rappeler le fournisseur, seules 41 % des entreprises l'appliquent. »                                         | Aucun.                                                                             |
| 0:30 0:38 | « Depuis octobre 2025, votre banque vérifie le nom du bénéficiaire. Mais personne ne lit l'email. »                                                                                                                                                               | Faire défiler jusqu'à la section « l'angle mort » (ou rester sur le haut de page). |
| 0:38 0:55 | « Bouclier, c'est ce second regard. Vous collez l'email : Bouclier vérifie l'expéditeur, son domaine, le compte bancaire et le message, avec dix-neuf règles explicables, et rend son verdict en moins d'une seconde. Stop, à vérifier, ou aucun signal majeur. » | Aucun.                                                                             |
| 0:55 1:00 | « Sans installation, sans rien conserver. Je vous montre. »                                                                                                                                                                                                       | Basculer sur l'onglet de l'atelier : la démo commence.                             |

## Le texte d'un seul tenant, pour répéter

> Lundi matin. Sophie, comptable dans une PME, reçoit un mail de son imprimeur : nouvelle banque,
> nouvel IBAN, facture de 48 000 euros à régler aujourd'hui. Elle paie. L'imprimeur n'a jamais écrit
> ce mail.
>
> 60 % des PME ont subi une tentative de fraude en un an. Chez les entreprises visées, la méthode
> numéro un, c'est le faux RIB. Et la parade connue, rappeler le fournisseur, seules 41 % des
> entreprises l'appliquent.
>
> Depuis octobre 2025, votre banque vérifie le nom du bénéficiaire. Mais personne ne lit l'email.
>
> Bouclier, c'est ce second regard. Vous collez l'email : Bouclier vérifie l'expéditeur, son domaine,
> le compte bancaire et le message, avec dix-neuf règles explicables, et rend son verdict en moins
> d'une seconde. Stop, à vérifier, ou aucun signal majeur.
>
> Sans installation, sans rien conserver. Je vous montre.

## Les chiffres dits, et d'où ils viennent

| Dit sur scène                                  | Source                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| 48 000 euros                                   | Montant de la facture du scénario 01 (48 320 €), fictif, arrondi à l'oral      |
| 60 % des PME, tentative en un an               | A1, étude Odoxa pour Allianz Trade, diapositive 6                              |
| Le faux RIB, méthode numéro un                 | A2, même étude, diapositive 9 (42 % des entreprises visées)                    |
| 41 % des entreprises rappellent le fournisseur | A3, même étude, diapositive 14 (toutes les entreprises, pas seulement les PME) |
| Vérification du nom depuis octobre 2025        | A7, rapport de l'OSMP 2025, page 33                                            |
| Dix-neuf règles                                | B, `ruleCatalog()` de `packages/core`                                          |
| Verdict en moins d'une seconde                 | B, 0,13 à 0,38 s mesurés en production, réseau compris                         |
| Sans rien conserver                            | B, aucune base de données (modèle de menaces, D-03)                            |

## Si le temps file

À couper dans cet ordre, sans rien changer au reste :

1. « Et la parade connue, rappeler le fournisseur, seules 41 % des entreprises l'appliquent. » (5 s)
2. « Stop, à vérifier, ou aucun signal majeur. » (3 s)

## Pièges à éviter

- Ne pas dire « l'IA détecte la fraude » : le verdict vient de règles, et la relecture IA n'est pas
  activée en production (ticket #21).
- Ne pas dire « Bouclier garantit » : le verdict favorable s'appelle « aucun signal majeur ».
- Ne pas lire l'écran : la minute se joue en regardant le jury.
