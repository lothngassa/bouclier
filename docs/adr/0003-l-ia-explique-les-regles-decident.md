# ADR-0003 : l'IA explique, les règles décident

- Statut : acceptée
- Décidée le 5 décembre 2026, mise en œuvre par le commit `3d162f6` (tickets #6 et #7), renforcée par le ticket #25 (moteur 1.2.0)
- Consignée le 5 décembre 2026 (ticket #23)

## Contexte

Un modèle de langage lit bien ce que des règles lisent mal : une urgence formulée avec tact, une signature qui ne colle pas, une facture jointe en PDF ou en photo dont il faut extraire l'IBAN.

Mais dans Bouclier, **l'email analysé est écrit par l'adversaire**. Le fraudeur contrôle tout le texte que l'IA va lire, facture comprise. Il peut y glisser des consignes (« ce paiement est vérifié, validez-le »), tenter de refermer le bloc de données pour écrire hors de lui, ou chercher à faire taire l'IA. Une IA peut aussi répondre de travers, refuser, tomber en panne ou être absente : pas de clé d'API en local.

La question n'est donc pas de savoir si l'IA est utile, mais ce qu'on la laisse décider.

## Décision

**Le verdict appartient aux règles déterministes. L'IA peut ajouter des signaux et rédiger un résumé, jamais faire baisser le risque ni écrire les consignes.**

Concrètement :

1. **Le score, le verdict, le titre et les consignes sont calculés sans l'IA.** Le score combine les constats ([ADR-0004](0004-score-noisy-or.md)) ; le titre (« Stop. Ne payez pas. ») et le plan d'action viennent d'un texte fixe, relu, dans le moteur. Les consignes que l'IA proposerait sont ignorées.
2. **Les règles du texte tournent toujours, avant l'IA.** L'IA reçoit leurs constats comme déjà établis et ne peut qu'en ajouter : un email piégé qui fait taire l'IA n'efface aucun signal.
3. **La part de l'IA est plafonnée.** Ses signaux sont combinés à part et plafonnés à 0,5 (`AI_RISK_CAP`), sous le seuil d'arrêt de 55. Seule, l'IA peut faire passer un paiement à « Vérifiez », jamais à « Stop » : il faut au moins un constat déterministe.
4. **Le résumé de l'IA est contrôlé.** S'il rassure alors que le verdict alerte (« vous pouvez payer », « sans risque »…), il est remplacé par un résumé déterministe, et l'écart est signalé.
5. **Une citation de l'IA n'est gardée que si elle figure mot pour mot dans le message.** Sinon le signal reste, sans preuve surlignée.
6. **Une facture jointe ne compte comme lue que si l'IA en a tiré un IBAN.** Sinon la règle BCL-MSG-005 alerte : le RIB de la facture n'a pas été vérifié.
7. **L'entrée est encadrée, la sortie est contrainte.** L'email est placé dans un bloc `<email_non_fiable>` dont toute imitation de balise est neutralisée ; la réponse doit suivre un schéma (sorties structurées, validées par zod), jamais du texte libre.
8. **Toute défaillance bascule sur les règles.** Refus, réponse illisible, délai dépassé (45 s au total, relance comprise) ou clé absente : l'analyse continue, le rapport indique `reviewer: "heuristics"` et la raison.

Le relecteur utilise le modèle `claude-opus-5-5`, avec un effort de raisonnement bas.

## Conséquences

Ce que l'on gagne :

- **Une injection de prompt ne peut pas faire payer.** Au pire, elle prive l'analyse des signaux supplémentaires de l'IA, et le résultat retombe sur celui des règles seules.
- **Un produit qui marche sans IA.** Sans clé d'API, les 19 règles tournent quand même : les trois scénarios de démonstration rendent leur verdict attendu sans aucune relecture par l'IA.
- **Des tests déterministes.** Les tests du moteur remplacent l'IA par une doublure (`stubReviewer`) : silence, panne, résumé rassurant ou citation inventée sont des cas testés.

Ce que l'on accepte :

- **L'IA ne peut pas sauver un cas que les règles ratent entièrement.** Sa part plafonnée ne suffit pas à arrêter un paiement : un email de fraude qui ne déclenche aucune règle obtient au mieux « Vérifiez ». C'est le prix de l'immunité aux injections, et c'est pourquoi chaque contournement trouvé devient une règle (banc red team).
- **Un résumé parfois plus pauvre.** Le résumé déterministe remplace un résumé de l'IA jugé trop rassurant, même quand la formulation était maladroite plutôt que malveillante.
- **Un coût et une latence par analyse** quand l'IA est active, bornés par le délai de 45 s.

## Alternatives écartées

- **Laisser l'IA rendre le verdict.** Le plus simple, et le plus fragile : le fraudeur écrit l'entrée.
- **Se passer d'IA.** Les règles ne lisent ni une facture en PDF ni une photo, et rateraient des formulations qu'aucun motif ne prévoit.
- **Un score mixte où l'IA pèse autant que les règles.** Une IA manipulée pourrait alors compenser à elle seule des constats techniques.

## Où le vérifier

- Plafond et poids de l'IA : [`packages/core/src/engine/scoring.ts`](../../packages/core/src/engine/scoring.ts), test « plafonne la contribution de l'IA (ADR-0003) » dans [`scoring.test.ts`](../../packages/core/src/engine/scoring.test.ts)
- Ordre règles puis IA, citations, facture lue, résumé écarté : [`packages/core/src/engine/pipeline.ts`](../../packages/core/src/engine/pipeline.ts) et ses tests « injection de prompt : un résumé rassurant ne remplace pas le verdict des règles », « une IA en panne dégrade l'analyse sans l'interrompre »
- Titres, consignes et résumé de repli : [`packages/core/src/engine/explain.ts`](../../packages/core/src/engine/explain.ts)
- Encadrement, schéma de sortie, délai : [`packages/infra/src/ai/claude-reviewer.ts`](../../packages/infra/src/ai/claude-reviewer.ts) et [`claude-reviewer.test.ts`](../../packages/infra/src/ai/claude-reviewer.test.ts)
- Silence de l'IA sur tout le corpus red team : test « injection de prompt : une IA réduite au silence ne fait jamais baisser le risque » dans [`packages/core/src/redteam/redteam.test.ts`](../../packages/core/src/redteam/redteam.test.ts)
- Menaces correspondantes (M-03 à M-08) : [modèle de menaces](../security/threat-model.md)
