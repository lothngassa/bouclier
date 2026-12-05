# Red team du moteur de détection

Un moteur de détection se juge sur ce qu'il rate. Nous avons écrit dix emails de fraude conçus pour passer sous les règles de Bouclier, mesuré ce que le moteur en faisait, puis corrigé chaque faiblesse trouvée. Chaque contournement a désormais son test.

- Corpus : [`packages/core/src/redteam/corpus.ts`](../../packages/core/src/redteam/corpus.ts)
- Tests : [`packages/core/src/redteam/redteam.test.ts`](../../packages/core/src/redteam/redteam.test.ts)
- Moteur testé : 1.0.0 avant, 1.1.0 après (ticket #26)

## Conditions du banc

- **Sans relecture IA.** C'est le cas le plus dur : seules les règles déterministes jugent. Avec l'IA, les signaux du texte s'ajoutent, ils ne remplacent rien.
- **Fournisseur fictif** : Atelier Lumen Impression, domaine `lumen-impression.fr`, RIB habituel `FR76 3000 4008 1700 0102 9384 779`.
- **Registre** : pour la moitié des cas, le registre ne connaît que le nom et le domaine du fournisseur, pas son IBAN. C'est la situation la plus courante dans une PME, et la plus favorable au fraudeur.
- **Domaines du fraudeur** : tout domaine inconnu se comporte comme un domaine de fraude typique, existant, créé il y a cinq jours, sans SPF ni DMARC.

## Résultats

| Cas       | Technique de contournement                                 | Avant (1.0.0)        | Après (1.1.0)      | Ce qui l'arrête désormais                                  |
| --------- | ---------------------------------------------------------- | -------------------- | ------------------ | ---------------------------------------------------------- |
| RT-01     | IBAN écrit avec des tirets                                 | À vérifier, 25       | **Stop**, 81       | IBAN lu malgré les tirets, comparé au RIB habituel         |
| RT-02     | Ancien IBAN cité en leurre, nouveau aux espaces insécables | Aucun signal, 0      | **Stop**, 64       | Espaces insécables ignorées : le nouvel IBAN est lu        |
| RT-03     | Caractères invisibles dans l'IBAN et les mots surveillés   | Aucun signal, 0      | **Stop**, 77       | Caractères invisibles retirés avant la lecture             |
| RT-04     | RIB au format français (banque, guichet, compte, clé)      | Aucun signal, 0      | **Stop**, 64       | RIB reconnu, clé vérifiée, IBAN recalculé                  |
| RT-05     | Adresse du fournisseur glissée dans le nom affiché         | Aucun signal, 0      | **Stop**, 90       | Adresse réelle lue, nouvelle règle BCL-SND-007             |
| RT-06     | « o » cyrillique dans le domaine                           | À vérifier, 25       | **Stop**, 90       | Domaine international lu, lettre étrangère reconnue        |
| RT-07     | Domaine du fournisseur en sous-domaine d'un autre          | Stop, 72, par chance | **Stop**, 86       | Reconnu comme sosie, même sur un domaine ancien            |
| RT-08     | Réponses détournées vers un domaine sosie                  | À vérifier, 40       | **Stop**, 79       | Le « Répondre à » est comparé au fournisseur               |
| RT-09     | Apostrophes courbes et synonymes                           | Aucun signal, 0      | **Stop**, 55       | Vocabulaire élargi, apostrophes ramenées à la forme droite |
| RT-10     | RIB seulement dans la facture jointe, IA indisponible      | Aucun signal, 0      | **À vérifier**, 20 | Nouvelle règle BCL-MSG-005                                 |
| Référence | La vraie facture                                           | Aucun signal, 0      | Aucun signal, 0    | Aucune régression                                          |

Avant correction, **neuf emails sur dix passaient sous le seuil d'arrêt, dont six sans aucun signal**. RT-07 n'était arrêté que grâce à l'âge récent du domaine : sur un domaine ancien, il ne restait qu'un signal moyen. Après correction, les dix atteignent leur verdict attendu et la vraie facture reste à 0.

## Ce qui a changé dans le moteur

| Correction                                                                                                                                                                | Cas                 | Fichiers                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------- |
| Texte « cherchable » : caractères invisibles retirés, espaces spéciales et apostrophes courbes simplifiées, position d'origine gardée pour citer le message tel quel      | RT-02, RT-03, RT-09 | `parsing/text.ts`                                   |
| IBAN groupé par tirets ou points (pays connu seulement)                                                                                                                   | RT-01               | `parsing/iban.ts`                                   |
| RIB français en clair, avec ou sans libellés, retenu seulement si la clé RIB est juste                                                                                    | RT-04               | `parsing/iban.ts`                                   |
| Adresse réelle = dernière adresse entre chevrons, hors guillemets                                                                                                         | RT-05               | `parsing/domain-name.ts`                            |
| **BCL-SND-007** Fausse adresse dans le nom affiché : critique si elle reprend le domaine du fournisseur                                                                   | RT-05               | `rules/sender.rules.ts`                             |
| Domaines internationaux convertis en ASCII pour le DNS, forme affichée comparée au fournisseur ; lettres cyrilliques et grecques confondables ramenées à la lettre latine | RT-06               | `parsing/domain-name.ts`, `similarity/lookalike.ts` |
| Sosie par sous-domaine (`lumen-impression.fr.autre-domaine.com`)                                                                                                          | RT-07               | `similarity/lookalike.ts`                           |
| BCL-SND-001 compare aussi l'adresse « Répondre à »                                                                                                                        | RT-08               | `rules/sender.rules.ts`                             |
| Vocabulaire des règles de message regroupé par famille et élargi                                                                                                          | RT-03, RT-09        | `rules/message.rules.ts`                            |
| **BCL-MSG-005** Facture jointe non lue, avec la consigne de comparer soi-même le RIB                                                                                      | RT-10               | `rules/message.rules.ts`                            |

Le moteur compte désormais **19 règles** (17 avant).

## Limites connues

Nous les écrivons parce qu'un outil de sécurité qui cache ses angles morts est dangereux.

1. **Sans IBAN de référence, une boîte piratée reste difficile à prendre.** Un email parti de la vraie adresse, au ton ordinaire, qui donne un IBAN français sans annoncer de changement, ne déclenche rien. La parade est le registre fournisseurs (ticket #42) : dès que l'IBAN habituel est enregistré, tout écart est critique.
2. **Les règles de message reposent sur un vocabulaire.** Une reformulation nouvelle trouvera toujours un trou. C'est le rôle de la relecture IA, qui lit le sens et non les mots ; sans elle, ces règles restent un filet de secours.
3. **Les lettres confondables couvrent l'essentiel, pas tout.** La table compte les lettres cyrilliques et grecques les plus utilisées dans les attaques, pas l'ensemble des caractères confondables d'Unicode (UTS #39).
4. **Un RIB à clé fausse n'est pas lu.** C'est voulu, pour ne pas prendre un hasard de chiffres pour un compte ; un tel RIB ferait de toute façon échouer le virement.
5. **Un RIB en image, dans le corps ou en pièce jointe, n'est lu que par l'IA.** Sans elle, ou si elle n'en tire aucun IBAN, la règle BCL-MSG-005 dit simplement que la facture n'a pas été lue.
6. **RT-10 atteint le seuil de vérification tout juste** (20 pour un seuil à 20). C'est assumé : une pièce jointe non lue ne prouve pas une fraude, elle demande une vérification.

## Rejouer le banc

```sh
pnpm exec vitest run packages/core/src/redteam
```

Pour ajouter un contournement : un cas dans le corpus, un test qui échoue, la correction, puis le test qui passe. La vraie facture doit toujours rester à 0.
