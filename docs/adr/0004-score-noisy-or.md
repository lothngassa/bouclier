# ADR-0004 : un score de risque « noisy-OR »

- Statut : acceptée
- Décidée le 5 décembre 2026, mise en œuvre par le commit `3d162f6` (ticket #6)
- Consignée le 5 décembre 2026 (ticket #23)

## Contexte

Les 19 règles de Bouclier n'ont pas la même force. Un IBAN qui change est presque une preuve ; un mot d'urgence dans le message n'est qu'un indice. Il faut pourtant en tirer un seul nombre, de 0 à 100, puis trois verdicts : « Stop », « Vérifiez », « Aucun signal majeur ».

Ce que l'on attend de la combinaison :

- un seul signal fort doit suffire à arrêter un paiement ;
- plusieurs signaux faibles doivent s'additionner, sans jamais dépasser 100 ;
- l'ordre des constats ne doit rien changer ;
- un constat de plus ne doit jamais faire baisser le risque ;
- chaque point du score doit pouvoir s'expliquer à une comptable.

Aucun jeu de données public d'emails de fraude au faux RIB, étiquetés et en français, ne permet d'apprendre ces poids.

## Décision

Chaque constat d'alerte porte un poids `w` entre 0 et 1, lu comme la probabilité qu'il trahisse à lui seul une fraude. Les constats rassurants (« IBAN identique au référentiel ») pèsent 0. Les risques se combinent en **noisy-OR**, comme des causes indépendantes :

```text
risque des règles  R = 1 - (1 - w1) x (1 - w2) x ... x (1 - wn)
risque de l'IA     A = min(0,5 ; 1 - produit des (1 - w) des signaux de l'IA)
score              S = arrondi(100 x (1 - (1 - R) x (1 - A)))
```

| Score       | Verdict                      |
| ----------- | ---------------------------- |
| 55 et plus  | Stop. Ne payez pas.          |
| de 20 à 54  | Vérifiez avant de payer.     |
| moins de 20 | Aucun signal majeur détecté. |

Poids de référence des règles par gravité : critique 0,6 ; élevée 0,35 ; moyenne 0,15 ; faible 0,05. Une règle peut s'en écarter quand son signal est plus ou moins probant : IBAN invalide 0,7, domaine sosie 0,65, domaine créé il y a moins de 30 jours 0,55, changement de banque 0,1. Les signaux de l'IA ont leurs propres poids (0,45 ; 0,3 ; 0,15 ; 0,05) et leur part est plafonnée à 0,5 ([ADR-0003](0003-l-ia-explique-les-regles-decident.md)).

Exemples calculés avec `riskScore` du moteur 1.2.0 :

| Constats                                                               | Score | Verdict             |
| ---------------------------------------------------------------------- | ----- | ------------------- |
| Un constat critique (0,6), par exemple le RIB a changé                 | 60    | Stop                |
| Un constat moyen (0,15)                                                | 15    | Aucun signal majeur |
| Deux constats moyens (0,15 et 0,15)                                    | 28    | Vérifiez            |
| Nouveau RIB annoncé, urgence, dissuasion d'appeler (0,25 ; 0,15 ; 0,3) | 55    | Stop                |
| Trois signaux critiques de l'IA seule (0,45 chacun)                    | 50    | Vérifiez            |
| Un constat élevé (0,35) et un signal critique de l'IA (0,45)           | 64    | Stop                |

## Conséquences

Ce que l'on gagne :

- **Les propriétés voulues, par construction.** Le score ne dépend pas de l'ordre des constats, reste sous 100 et ne baisse jamais quand on ajoute un constat.
- **Un score explicable.** Le rapport affiche chaque constat d'alerte avec son poids en pourcentage : la comptable voit ce qui pèse.
- **Une seule formule pour les règles et l'IA**, avec un plafond qui garde l'IA à sa place.

Ce que l'on accepte :

- **Des poids fixés à la main, pas appris.** Ils sont tenus par les tests : les scénarios de démonstration et les dix cas du banc red team vérifient le verdict attendu à chaque changement.
- **Une hypothèse d'indépendance fausse.** Un domaine sosie est souvent aussi un domaine récent : ces deux signaux se renforcent alors qu'ils viennent du même achat. On l'accepte, car cette corrélation est justement la marque d'une fraude ; sur une vraie facture, aucun des deux ne se déclenche.
- **Des seuils choisis, pas calibrés.** Avec 55 et 20, un seul constat critique arrête le paiement et un seul constat moyen ne déclenche pas d'alerte ; aucune donnée réelle ne les a validés.

## Alternatives écartées

- **Une somme plafonnée à 100.** Deux constats critiques dépasseraient le plafond et l'information se perdrait ; trois indices faibles pèseraient autant qu'une preuve.
- **Le maximum des poids.** Dix indices faibles ne vaudraient pas plus qu'un seul.
- **Un modèle appris** (régression logistique, gradient boosting). Pas de données étiquetées, et un modèle opaque se justifie mal devant un utilisateur à qui l'on dit de ne pas payer.
- **Un score donné par l'IA.** Écarté par l'[ADR-0003](0003-l-ia-explique-les-regles-decident.md).

## Où le vérifier

- Formule, poids de l'IA, plafond et seuils : [`packages/core/src/engine/scoring.ts`](../../packages/core/src/engine/scoring.ts)
- Poids de référence des règles : [`packages/core/src/rules/rule.ts`](../../packages/core/src/rules/rule.ts) (`WEIGHT`)
- Tests « combine sans dépendre de l'ordre », « un changement de RIB seul suffit à arrêter le paiement » : [`packages/core/src/engine/scoring.test.ts`](../../packages/core/src/engine/scoring.test.ts)
- Poids affichés dans le rapport : [`apps/web/src/features/analysis/risk-breakdown.tsx`](../../apps/web/src/features/analysis/risk-breakdown.tsx)
