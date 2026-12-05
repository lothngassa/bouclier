# Vidéo de démo : découpage plan par plan et sous-titres

Préparation du ticket #32. La vidéo raconte la démo **sans voix** : elle est intégrée à la page
publique, où elle se lance sans le son, souvent sur un téléphone. Tout ce qu'il faut comprendre passe
donc par l'image et par les sous-titres.

- Contraintes du ticket : 2 minutes au plus, lisible sur mobile, les trois scénarios et le test de
  domaine.
- Durée prévue : 1 min 52 s, en 16 plans.
- Tournage : par Loth, dimanche matin, sur la production, une fois l'atelier (#14) et la page publique
  fusionnés (vague 3 du plan). Ce document ne suppose aucun tournage fait.
- Intégration : fichier déposé par Loth dans `apps/web/public/`, intégré à la page par la session G.
- Libellés et gestes relus sur la production le 6 décembre 2026, après la fusion de l'atelier (#14,
  PR #64), en 1440 x 900 et en thème sombre.

## Décisions à prendre avant de filmer

| Décision           | Proposition                                                                                       | Pourquoi                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Format de l'image  | 16:9, 1920 x 1080, avec des plans recadrés serré sur la zone utile                                | Lisible en grand sur le bureau ; les recadrages gardent le texte lisible sur un téléphone |
| Variante           | Carré 1:1, 1080 x 1080                                                                            | Plus grand sur un téléphone, mais moins de place pour l'atelier sur le bureau             |
| Sous-titres        | Incrustés dans l'image, plus un fichier WebVTT facultatif pour l'accessibilité                    | Une vidéo muette en lecture automatique n'affiche pas toujours une piste séparée          |
| Thème              | Sombre                                                                                            | Choix retenu pour la démo du pitch                                                        |
| Domaine du plan 13 | Le même que la démo sur scène ([demo-2-minutes.md](demo-2-minutes.md), « Le domaine de la démo ») | La vidéo est publique et durable : le choix du domaine compte encore plus qu'en direct    |

## Réglages de tournage

1. Production à jour, thème sombre, fenêtre du navigateur à 1920 x 1080, zoom du navigateur réglé
   pour que l'atelier tienne en largeur (125 % à essayer d'abord).
2. Barre de favoris masquée, extensions et notifications coupées, curseur agrandi ou surligné.
3. Chaque plan se filme seul, en pages vierges, avec deux secondes de marge avant et après le geste :
   le montage coupe dans la marge.
4. Enregistrement à 30 images par seconde au moins. Montage avec recadrage et zoom (Clipchamp, livré
   avec Windows 11, suffit).
5. Export en MP4 (H.264), sans piste audio, 2 minutes au plus. Garder le fichier léger : il est servi
   tel quel par le site.
6. Une image fixe du plan 5 (le verdict) sert d'affiche avant la lecture.

## Lisibilité sur un téléphone

Sur un téléphone tenu droit, une vidéo 16:9 fait environ 360 pixels de large : l'atelier entier y est
illisible. D'où trois règles, vérifiées sur le texte ci-dessous par un script :

- **Recadrer** : chaque plan montre une seule zone de l'écran, assez grande pour que son texte se lise
  sur le téléphone (la colonne « Recadrage » dit laquelle).
- **Sous-titres courts** : deux lignes au plus, 32 caractères par ligne au plus, en blanc sur un
  bandeau sombre, hauteur de texte d'environ 6 % de l'image, centrés en bas.
- **Temps de lecture** : 2 secondes au moins par sous-titre, 15 caractères par seconde au plus.

Contrôle d'acceptation : ouvrir le MP4 exporté sur un téléphone, intégré dans la page, en portrait.
Chaque sous-titre se lit sans zoomer, et chaque plan recadré laisse lire le chiffre ou le mot qu'il
montre.

## Le découpage

| Plan | Temps     | Ce qu'on filme et le geste                                                                                                                                                                                  | Recadrage                                                          | Sous-titre (n°) |
| ---- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------- |
| 1    | 0:00 0:06 | Carton titre : « Bouclier », puis « Un second regard sur chaque RIB, avant le virement. »                                                                                                                   | Plein cadre, texte en grand                                        | aucun           |
| 2    | 0:06 0:12 | Atelier vierge. Clic sur « DÉMO 01, Le faux fournisseur » : les champs se remplissent.                                                                                                                      | Les trois boutons de démo, puis le formulaire                      | 1               |
| 3    | 0:12 0:20 | Le mail chargé, dans le bloc « Le message reçu » : objet « URGENT », nouvel IBAN `LT66`, puis le champ « Message » défilé jusqu'à la phrase « merci de ne pas appeler nos bureaux » (sous le bas du champ). | Le champ « Message », zoom lent vers la phrase                     | 2               |
| 4    | 0:20 0:24 | Clic sur « Analyser la demande » : la saisie se replie en une ligne « Demande analysée », les étapes défilent.                                                                                              | Le bouton, puis la frise des étapes                                | 3               |
| 5    | 0:24 0:32 | Le verdict : bouclier « STOP », « Ne payez pas. », anneau 99 / 100, les quatre contrôles à droite.                                                                                                          | L'anneau, le bouclier « STOP » et le titre                         | 4               |
| 6    | 0:32 0:40 | Le bloc « Le domaine sosie, à la loupe » (clic sur le contrôle « Expéditeur » du verdict) : la lettre fautive marquée.                                                                                      | Les deux lignes « Vrai fournisseur » et « Expéditeur »             | 5               |
| 7    | 0:40 0:47 | Le bloc « Âge du domaine expéditeur » (clic sur le contrôle « Domaine » du verdict), puis, plus bas, « L'email, annoté ».                                                                                   | « 3 jours », puis la ligne « Répondre à »                          | 6               |
| 8    | 0:47 0:54 | Le bloc « Que faire maintenant », juste sous le verdict.                                                                                                                                                    | Les deux premières consignes                                       | 7               |
| 9    | 0:54 1:00 | Retour en haut, clic sur « Modifier la demande » : les démos reviennent. Clic sur « DÉMO 02, La boîte mail piratée », puis « Analyser la demande ».                                                         | Les boutons de démo, puis le bouton d'analyse                      | 8               |
| 10   | 1:00 1:08 | « Journal des vérifications », au bas du rapport : domaine habituel, créé il y a 10 ans, protégé.                                                                                                           | Les lignes du domaine et de l'expéditeur                           | 9               |
| 11   | 1:08 1:16 | Le verdict : bouclier « STOP », anneau 73, contrôles « Expéditeur » et « Domaine » « conforme » ; puis le bloc « Le RIB a changé ».                                                                         | L'anneau et les contrôles, puis la ligne du RIB                    | 10              |
| 12   | 1:16 1:24 | « Modifier la demande », clic sur « DÉMO 03, La vraie facture », « Analyser la demande » : anneau à 0.                                                                                                      | L'anneau à 0, « Aucun signal majeur détecté. » et la mise en garde | 11              |
| 13   | 1:24 1:30 | Page du test de domaine. Saisie du domaine choisi, Entrée.                                                                                                                                                  | Le champ et le bouton « Tester »                                   | 12              |
| 14   | 1:30 1:38 | La note sur l'échelle A à F et la phrase « N'importe qui peut envoyer un email... ».                                                                                                                        | L'échelle et la phrase                                             | 13              |
| 15   | 1:38 1:45 | Le correctif, clic sur « Copier le correctif » : le bouton affiche « Copié ».                                                                                                                               | Le bloc du correctif                                               | 14              |
| 16   | 1:45 1:52 | Carton de fin : « Bouclier », l'adresse du site, « Avant chaque virement. »                                                                                                                                 | Plein cadre, texte en grand                                        | aucun           |

## Les sous-titres

Texte définitif, au format WebVTT : c'est la source unique du texte à incruster. Les numéros
correspondent à la dernière colonne du découpage. Les sous-titres 12 et 13 dépendent du domaine
choisi : ils sont écrits pour une note C, comme la démo sur scène.

```vtt
WEBVTT

1
00:00:06.500 --> 00:00:11.800
Sophie, comptable, reçoit
ce mail de son imprimeur.

2
00:00:12.300 --> 00:00:19.800
Nouvelle banque, nouvel IBAN,
« ne pas appeler nos bureaux ».

3
00:00:20.200 --> 00:00:23.800
Bouclier analyse la demande.

4
00:00:24.300 --> 00:00:31.800
Stop. Ne payez pas.
99 sur 100, onze signaux.

5
00:00:32.300 --> 00:00:39.800
Adresse sosie : un « l »
à la place du « i ».

6
00:00:40.300 --> 00:00:46.800
Domaine créé il y a quelques
jours, réponses vers Gmail.

7
00:00:47.300 --> 00:00:53.800
La consigne : appeler le
numéro de votre fichier.

8
00:00:54.300 --> 00:00:59.800
Plus vicieux : la vraie boîte
du fournisseur est piratée.

9
00:01:00.300 --> 00:01:07.800
Bon domaine, ancien, protégé.
L'expéditeur est authentique.

10
00:01:08.300 --> 00:01:15.800
Stop quand même : 73.
Ce n'est pas le RIB habituel.

11
00:01:16.300 --> 00:01:23.800
La vraie facture : 0.
Pas de fausse alerte.

12
00:01:24.300 --> 00:01:29.800
Un fraudeur peut-il
écrire en votre nom ?

13
00:01:30.300 --> 00:01:37.800
Note C : n'importe qui peut
se faire passer pour lui.

14
00:01:38.300 --> 00:01:44.800
Le correctif exact,
prêt à copier.
```

## Ce que chaque plan doit montrer à l'écran

Relu en production le 6 décembre 2026, après la fusion de l'atelier (#14, PR #64) ; mesures du produit
dans [chiffres-et-sources.md](chiffres-et-sources.md), partie B. Si l'écran du jour dit autre chose,
c'est le sous-titre qui s'adapte, jamais l'inverse.

| Plan | Valeur attendue à l'écran                                                                                                        |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- |
| 5    | Anneau 99 / 100, bouclier « STOP », « Ne payez pas. », « 11 signaux d'alerte »                                                   |
| 6    | `lumen-impression.fr` contre `lumen-impresslon.fr`, « 1 caractère de différence »                                                |
| 7    | « 3 jours » (donnée simulée, domaine fictif de démonstration), réponse vers `gmail.com` sur la ligne « Répondre à »              |
| 10   | « Domaine habituel du fournisseur », « Domaine créé il y a 10 ans », « Domaine protégé contre l'usurpation », chacun « Vérifié » |
| 11   | Anneau 73, bouclier « STOP », « Expéditeur » et « Domaine » « conforme », « Le RIB a changé », « Nouvelle banque »               |
| 12   | Anneau 0, « Aucun signal majeur détecté. », « Ce résultat ne garantit pas l'absence de fraude. »                                 |
| 14   | Note du domaine choisi, relue le matin du tournage (`iana.org` : C, 65 / 100, « Usurpable par email », le 6 décembre)            |
