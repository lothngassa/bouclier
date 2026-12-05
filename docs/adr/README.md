# Décisions d'architecture (ADR)

Chaque décision qui engage le produit sur la durée est consignée ici : le contexte, ce qui a été décidé, ce que l'on y gagne, ce que l'on accepte en échange, les options écartées, et où la vérifier dans le code.

| N°                                                    | Décision                                                   | Statut   |
| ----------------------------------------------------- | ---------------------------------------------------------- | -------- |
| [ADR-0001](0001-monorepo-hexagonal.md)                | Un monorepo hexagonal, le moteur au centre                 | Acceptée |
| [ADR-0002](0002-verifications-passives.md)            | Des vérifications passives, sur des informations publiques | Acceptée |
| [ADR-0003](0003-l-ia-explique-les-regles-decident.md) | L'IA explique, les règles décident                         | Acceptée |
| [ADR-0004](0004-score-noisy-or.md)                    | Un score de risque « noisy-OR »                            | Acceptée |

## Écrire une nouvelle ADR

1. Copier la structure d'une ADR existante dans `docs/adr/NNNN-sujet-en-minuscules.md`, avec le numéro suivant.
2. Remplir les sections : contexte, décision, conséquences (gains et contreparties), alternatives écartées, où le vérifier.
3. L'ajouter au tableau ci-dessus, dans la même PR que le code qu'elle justifie.

Une ADR acceptée ne se réécrit pas : si la décision change, une nouvelle ADR la remplace et l'ancienne passe au statut « remplacée par ADR-NNNN ». Le code cite une ADR par son numéro, par exemple `(ADR-0003)` dans un commentaire : ces numéros ne changent jamais.
