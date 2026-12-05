---
name: add-detection-rule
description: "Ajoute une règle de détection au moteur (packages/core) de bout en bout : identifiant BCL libre, règle documentée pour le catalogue public, tests qui prouvent qu'elle attrape la fraude sans faux positif sur la vraie facture, red team et scénarios inchangés, version du moteur. À utiliser quand Bouclier doit repérer un nouveau signal de fraude."
argument-hint: "<signal de fraude à détecter>"
---

# Ajouter une règle de détection

Signal à détecter : $ARGUMENTS

## Quand l'utiliser

Quand un mode opératoire de fraude échappe au moteur : idée nouvelle, contournement trouvé par
l'agent `fraud-red-team`, ticket ouvert avec le modèle « Règle de détection ». Pas pour régler un
poids ou un seuil : ce sont des décisions de scoring à présenter à Loth.

## Avant de coder

1. **Un ticket** avec le modèle `.github/ISSUE_TEMPLATE/detection-rule.yml` : signal, exemple
   anonymisé, risque de faux positifs. S'il n'existe pas, rédiger son texte et le proposer à Loth.
2. **Accord de Loth** : pendant le plan des sessions parallèles, `packages/core` est un fichier
   partagé (petite PR à part).
3. **Lire le contrat** : `packages/core/src/rules/rule.ts` (`DetectionRule`, `RuleContext`,
   `RuleHit`, `WEIGHT`, `pass`), `rules/registry.ts`, le fichier de la catégorie, puis
   `engine/scoring.ts` (seuils, noisy-OR) et `engine/pipeline.ts` (étapes).

## Étapes

1. **Catégorie, étape, identifiant.**

   | Préfixe     | Fichier                  | Ce que la règle lit                               |
   | ----------- | ------------------------ | ------------------------------------------------- |
   | `BCL-IBAN-` | `rules/iban.rules.ts`    | IBAN demandé, IBAN de référence                   |
   | `BCL-SND-`  | `rules/sender.rules.ts`  | expéditeur, « Répondre à », Return-Path, en-têtes |
   | `BCL-DOM-`  | `rules/domain.rules.ts`  | faits DNS et RDAP du domaine (étape `domain`)     |
   | `BCL-MSG-`  | `rules/message.rules.ts` | texte du message (étape `message`)                |

   Numéro suivant : `rg -o "BCL-MSG-[0-9]{3}" packages/core/src | sort -u` (adapter le préfixe).
   Un identifiant n'est jamais réutilisé, même pour une règle supprimée.

2. **Tests d'abord (rouges)**, dans `rules/<catégorie>.rules.test.ts` (modèle :
   `message.rules.test.ts`). Au minimum :
   - la règle se déclenche sur l'exemple de fraude, avec le fournisseur fictif `SUPPLIER` de
     `demo/scenarios.ts` ;
   - elle se déclenche encore sur une reformulation : synonymes, apostrophes courbes, caractères
     invisibles (cas RT-03 et RT-09 du red team, aides de `parsing/text.ts`) ;
   - elle reste muette sur `SCENARIO_REQUESTS.genuineInvoice` ;
   - la preuve citée (`evidence.quote`) figure mot pour mot dans le message.
3. **La règle.** Un objet `DetectionRule` :
   - `name`, `checks` (une phrase) et `rationale` (le mode opératoire déjoué) en français clair,
     plus de 20 caractères chacun : ils sont publiés sur `/regles` et `GET /api/v1/rules` ;
   - `maxSeverity` et un poids pris dans `WEIGHT`, sauf raison écrite en commentaire ;
   - pure et déterministe : pas d'I/O, `ctx.now` au lieu de `Date.now()` ;
   - ajoutée au tableau exporté de sa catégorie (l'ordre est celui du catalogue).
4. **Effet sur les verdicts.** `pnpm exec vitest run packages/core` : les tests du registre, des
   scénarios et du red team passent ; la vraie facture reste « Aucun signal » à 0, les deux
   fraudes restent « Stop ». Noter les scores avant et après (sortie de commande, pas de mémoire).
5. **Version du moteur**, dans un commit à part `chore(core): moteur X.Y.Z` : `ENGINE_VERSION`
   dans `engine/pipeline.ts` et `version` de `packages/core/package.json`, montées ensemble
   (mineure pour une règle nouvelle). Les rapports affichent cette version.
6. **Documentation.** Si la règle ferme un contournement du red team, compléter
   `docs/security/red-team.md` et ajouter le cas au corpus. Le catalogue public se génère depuis
   le registre : rien d'autre à écrire.
7. **Barrière** : `/quality-gate`, puis commit `feat(core): règle BCL-XXX-NNN, <nom>` dont le
   corps dit le signal et le risque de faux positifs.
