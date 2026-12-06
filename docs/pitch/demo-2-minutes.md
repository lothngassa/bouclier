# Démo : deux minutes, le scénario 01 puis le test de domaine

La démo suit la minute du duel ([duel-1-minute.md](duel-1-minute.md)). Elle montre deux choses, dans
cet ordre : **Bouclier arrête un faux RIB avant le virement**, puis **Bouclier dit à une entreprise si
un fraudeur peut écrire en son nom**.

- Durée visée : 1 min 55 s. Le texte compte 220 mots, soit 1 min 28 s à 150 mots par minute ; les
  gestes et les silences font le reste. Estimation à confirmer au chronomètre, en conditions réelles.
- Tout se passe en production, sur `https://bouclier-jet.vercel.app`, en thème sombre.
- Mode mesuré : règles seules (la relecture IA n'est pas activée en production, ticket #21). L'analyse
  répond en moins d'une seconde : 0,13 à 0,38 s, réseau compris (six mesures le 6 décembre 2026).
- Les libellés entre guillemets ont été relus sur la production le 6 décembre 2026, après la fusion
  de l'atelier (#14, PR #64), en 1440 x 900 et en thème sombre. Les relire de nouveau si l'écran
  change.

## Avant de monter sur scène

1. Navigateur en plein écran (F11), zoom réglé pour que le verdict (anneau, bouclier « STOP », titre
   « Ne payez pas. ») et ses quatre contrôles, à droite, tiennent ensemble à l'écran du
   vidéoprojecteur.
2. **Onglet 1** : l'atelier, `/analyser`, vierge (aucun scénario chargé). **Onglet 2** : le test de
   domaine, `/domaine`, vierge. Passer de l'un à l'autre avec Ctrl+1 et Ctrl+2.
3. Moins de cinq minutes avant le passage : lancer une fois « DÉMO 01 » puis le domaine choisi, pour
   réveiller le serveur et remplir le cache du domaine ; puis recharger les deux onglets pour repartir
   de pages vierges.
4. Vérifier le domaine choisi le matin même : sa note lit le DNS public du moment
   (voir « Le domaine de la démo » plus bas).
5. Plan B ouvert dans un troisième onglet hors ligne : la vidéo de démo (#32), copiée sur l'ordinateur.

## Le script

| Temps     | À dire                                                                                                                                                                       | Geste et ce qu'on voit                                                                                                                                                                                 |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0:00 0:06 | « Voici l'atelier de Bouclier. Je charge le mail reçu par Sophie. »                                                                                                          | Onglet 1. Clic sur la carte « DÉMO 01, Le faux fournisseur », dans le bandeau au-dessus du formulaire. Les champs se remplissent.                                                                      |
| 0:06 0:16 | « À gauche, ce que Sophie sait déjà de son imprimeur : son domaine habituel, et l'IBAN qu'elle lui paie d'habitude. »                                                        | Pointer le bloc 01 « Votre fournisseur de référence », à gauche : `lumen-impression.fr` et l'IBAN `FR76`.                                                                                              |
| 0:16 0:28 | « À droite, le mail : urgent, nouvelle banque, nouvel IBAN. Et cette phrase : merci de ne pas appeler nos bureaux. »                                                         | Bloc 02 « Le message reçu », à droite : pointer l'objet « URGENT », puis faire défiler le champ « Message » jusqu'à la phrase « merci de ne pas appeler nos bureaux » (elle est sous le bas du champ). |
| 0:28 0:31 | « J'analyse. »                                                                                                                                                               | Clic sur « Analyser la demande », en bas du bloc 03 « Le paiement demandé ». La saisie se replie en une ligne « Demande analysée », les étapes défilent, le verdict tombe en moins d'une seconde.      |
| 0:31 0:43 | « Stop. Ne payez pas. Indice de risque : 99 sur 100, onze signaux. Et chaque signal est surligné dans le mail lui-même. »                                                    | Laisser le verdict 3 secondes : bouclier « STOP », titre « Ne payez pas. », anneau 99 / 100. Puis clic sur le contrôle « Message », à droite du verdict : la page descend sur « L'email, annoté ».     |
| 0:43 0:55 | « Premier signal : l'adresse. Lumen-impresslon : un L à la place du I. Bouclier compare les deux domaines lettre à lettre. »                                                 | Touche Début (retour au verdict), puis clic sur le contrôle « Expéditeur » : « Le domaine sosie, à la loupe », la lettre fautive est marquée, « 1 caractère de différence ».                           |
| 0:55 1:05 | « Ce domaine a été créé il y a quelques jours, sans aucune protection. Les réponses partent vers une adresse Gmail. Et le compte est en Lituanie, pas sur le RIB habituel. » | « Âge du domaine expéditeur », juste sous le sosie : « 3 jours », SPF et DMARC « absent ». Puis « Le RIB a changé », à droite du sosie : Lituanie, « CHANGÉ ».                                         |
| 1:05 1:15 | « Surtout, Bouclier dit quoi faire : ne rien payer, et appeler le fournisseur au numéro de votre fichier. Jamais celui du mail. »                                            | Touche Début : « Que faire maintenant », juste sous le verdict, consignes 01 et 02.                                                                                                                    |
| 1:15 1:20 | « L'autre face du problème : un fraudeur peut-il écrire en votre nom, à vos clients ? »                                                                                      | Ctrl+2 : onglet du test de domaine.                                                                                                                                                                    |
| 1:20 1:26 | « Je teste un domaine réel, en direct. »                                                                                                                                     | Taper le domaine choisi dans « Le domaine de vos adresses email », puis Entrée. Résultat en moins d'une seconde.                                                                                       |
| 1:26 1:42 | « Note C. Le domaine publie une politique anti-usurpation, mais en simple observation : n'importe qui peut envoyer un mail en se faisant passer pour lui. »                  | Montrer la note sur l'échelle A à F et la phrase « N'importe qui peut envoyer un email en se faisant passer pour @... ».                                                                               |
| 1:42 1:50 | « Bouclier donne l'enregistrement exact à publier. On copie, on l'envoie à son prestataire. »                                                                                | Descendre sur « 1 correctif à transmettre à votre prestataire », clic sur « Copier le correctif », à droite du titre : le bouton affiche « Copié ».                                                    |
| 1:50 1:55 | « Un mail, une seconde pour savoir s'il faut payer. Un domaine, un enregistrement pour ne plus servir d'appât. C'est Bouclier. »                                             | Regard vers le jury. Fin.                                                                                                                                                                              |

## Le texte d'un seul tenant, pour répéter

> Voici l'atelier de Bouclier. Je charge le mail reçu par Sophie.
>
> À gauche, ce que Sophie sait déjà de son imprimeur : son domaine habituel, et l'IBAN qu'elle lui
> paie d'habitude.
>
> À droite, le mail : urgent, nouvelle banque, nouvel IBAN. Et cette phrase : merci de ne pas
> appeler nos bureaux.
>
> J'analyse.
>
> Stop. Ne payez pas. Indice de risque : 99 sur 100, onze signaux. Et chaque signal est surligné
> dans le mail lui-même.
>
> Premier signal : l'adresse. Lumen-impresslon : un L à la place du I. Bouclier compare les deux
> domaines lettre à lettre.
>
> Ce domaine a été créé il y a quelques jours, sans aucune protection. Les réponses partent vers une
> adresse Gmail. Et le compte est en Lituanie, pas sur le RIB habituel.
>
> Surtout, Bouclier dit quoi faire : ne rien payer, et appeler le fournisseur au numéro de votre
> fichier. Jamais celui du mail.
>
> L'autre face du problème : un fraudeur peut-il écrire en votre nom, à vos clients ?
>
> Je teste un domaine réel, en direct.
>
> Note C. Le domaine publie une politique anti-usurpation, mais en simple observation : n'importe qui
> peut envoyer un mail en se faisant passer pour lui.
>
> Bouclier donne l'enregistrement exact à publier. On copie, on l'envoie à son prestataire.
>
> Un mail, une seconde pour savoir s'il faut payer. Un domaine, un enregistrement pour ne plus servir
> d'appât. C'est Bouclier.

## Si le temps file

À couper dans cet ordre, sans rien changer au reste :

1. « Et chaque signal est surligné dans le mail lui-même. » (3 s)
2. « Je teste un domaine réel, en direct. » (2 s) : taper le domaine en silence.
3. « Les réponses partent vers une adresse Gmail. » (2 s)

## Ce que la démo affiche, relu en production le 6 décembre 2026

Scénario 01, « Le faux fournisseur » (domaines fictifs, données DNS simulées et signalées comme
telles à l'écran) : anneau 99 / 100, bouclier « STOP », titre « Ne payez pas. », « 11 signaux
d'alerte », 19 règles évaluées. Les signaux cités sur scène :

| Dit sur scène                       | Constat du rapport                         | Règle        |
| ----------------------------------- | ------------------------------------------ | ------------ |
| Un L à la place du I                | « Adresse sosie du fournisseur », critique | BCL-SND-001  |
| Créé il y a quelques jours          | « Domaine créé il y a 3 jours », critique  | BCL-DOM-002  |
| Sans aucune protection              | « Aucune protection anti-usurpation »      | BCL-DOM-003  |
| Les réponses partent vers Gmail     | « Vos réponses partent ailleurs »          | BCL-SND-004  |
| Le compte est en Lituanie           | « Compte en Lituanie »                     | BCL-IBAN-003 |
| Pas sur le RIB habituel             | « Le RIB a changé », critique              | BCL-IBAN-002 |
| Merci de ne pas appeler nos bureaux | « On vous dissuade de vérifier »           | BCL-MSG-003  |

Le rapport dit « 3 jours » partout, comme la donnée simulée (écart corrigé par #55) : à l'oral,
« il y a quelques jours » reste juste.

## Le domaine de la démo

**À choisir par Loth.** Le script est écrit pour un domaine noté C, avec un correctif DMARC. Mesures
en production le 5 décembre 2026, relues le 6 décembre : notes inchangées.

| Domaine                   | Note | Ce que dit l'écran                          | Pour                                                                | Contre                                                      |
| ------------------------- | ---- | ------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------- |
| `iana.org`                | C    | Usurpable, DMARC en observation, SPF souple | Neutre, et parlant : l'IANA coordonne la racine des noms de domaine | Peu connu d'un jury non technique                           |
| `cybedefend.com`          | C    | Usurpable, DMARC en observation             | Le partenaire de l'arène : effet garanti                            | Montrer le domaine du partenaire comme usurpable, en public |
| `github.io`               | D    | Usurpable, aucune politique DMARC           | Plus grave, donc correctif « Activer DMARC »                        | Personne n'écrit depuis `@github.io` : moins crédible       |
| Clic sur `impots.gouv.fr` | A    | Protégé                                     | Aucun clavier : un clic sur la suggestion                           | Aucun correctif à montrer : la démo perd sa chute           |

Recommandation : `iana.org` en duel (neutre, une phrase suffit à le présenter) ; en finale, proposer
au jury de taper le domaine de son entreprise, avec `iana.org` en repli. Si le domaine choisi n'est
pas noté C le jour J, adapter les deux phrases de 1:26 à 1:50 : une note D ou F se dit « aucune
politique anti-usurpation », une note A ou B se dit « protégé », et la chute devient « votre domaine
à vous, l'avez-vous testé ? ».

## Si quelque chose casse

| Incident                                | Réaction, sans s'excuser plus d'une phrase                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| L'analyse ne répond pas en 3 secondes   | « Le réseau de la salle hésite. » Recliquer une fois. Sinon, onglet 3 : la vidéo, reprise à son verdict. |
| Message d'erreur sur le test de domaine | « Le DNS public ne répond pas ; voici la même mesure, ce matin. » Montrer la vidéo au plan du domaine.   |
| Le domaine change de note               | Lire la note affichée, appliquer l'adaptation ci-dessus : le message tient avec toutes les notes.        |
| Plus de connexion du tout               | Vidéo plein écran ; dire le texte du script par-dessus, aux mêmes temps.                                 |
