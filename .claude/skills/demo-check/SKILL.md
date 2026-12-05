---
name: demo-check
description: "Vérifie que la démo du pitch tient sur une URL (production par défaut) : chaque page répond, l'API publie son catalogue et la version attendue du moteur, la CSP est servie, les trois scénarios rendent le bon verdict par le vrai flux. Rend un GO ou un NO-GO daté. À lancer avant chaque passage devant le jury et après chaque fusion."
argument-hint: "[url, par défaut https://bouclier-jet.vercel.app]"
---

# Contrôle de la démo

URL demandée (vide : production) : $ARGUMENTS

## Quand l'utiliser

- Après chaque fusion sur `main`, une fois le déploiement Vercel terminé.
- Avant l'inscription aux duels, avant chaque duel, avant la finale : un lien cassé au moment du
  pitch élimine l'équipe.
- Sur un build local (`pnpm --filter @bouclier/web build` puis `start`) avant de fusionner une PR
  qui touche une page ou l'API.

## Étapes

1. **URL.** Celle donnée, sinon `https://bouclier-jet.vercel.app`. Heure du contrôle :
   `date "+%Y-%m-%d %H:%M"`.
2. **Smoke test, deux fois** (les durées varient d'un appel à l'autre) :
   `pnpm smoke <url>`. Il vérifie les pages, le catalogue `GET /api/v1/rules`, la CSP, les refus
   422 et 415 de l'API, et les trois scénarios de `packages/core/src/demo/scenarios.ts` à travers
   le flux NDJSON réel : deux « stop », la vraie facture « clear ».
3. **Bonne version en ligne.** Comparer la version servie à celle du dépôt :
   - servie : `curl -s <url>/api/v1/rules`, champ `engineVersion`, et le nombre de règles ;
   - attendue : `ENGINE_VERSION` dans `packages/core/src/engine/pipeline.ts` sur `origin/main`
     (`git fetch origin` d'abord) et le nombre de règles du registre ;
   - un écart veut dire que le dernier déploiement n'est pas en ligne : le signaler.
4. **Exigences du pitch**, une fois la page publique livrée (tickets #31 et #32) : la page
   d'accueil contient la vidéo (`<video`) et ses sous-titres (`<track`). Avant cela : « non
   applicable ».
5. **Compte rendu.**

   | Contrôle | Résultat | Mesure (recopiée de la sortie) |
   | -------- | -------- | ------------------------------ |

   Puis **GO** si tout est vert, sinon **NO-GO** avec ce qui casse.

## En cas de NO-GO

Ne jamais corriger la production à la main ni pousser sur `main`. Prévenir Loth tout de suite,
avec la ligne en échec, puis proposer un ticket de correction et sa PR.
