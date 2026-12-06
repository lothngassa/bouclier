# Audit CybeDefend du dépôt (#29)

Quête annexe de l'arène : passer notre propre code à l'outil du partenaire. CybeDefend Community
Edition, commande `/cybedefend` (audit standard, pas `deep`), lancée par Claude Code dans un
worktree du dépôt, tableau de bord local sur `127.0.0.1`.

Deux passes, le 6 décembre 2026 :

- **Première passe** : `main` au commit `812a5cd`, entre 00 h 50 et 01 h 20. Durée : 1 154 s pour
  la première étape, dont 730 s d'installation du tableau de bord (premier lancement) et 368 s de
  scanners ; 11 s pour l'envoi et le verdict. Verdict : « SHIP, 14 à corriger », 12 constats
  bloquants.
- **Correctifs**, fusionnés : PR [#74](https://github.com/lothngassa/bouclier/pull/74) (ferme
  [#70](https://github.com/lothngassa/bouclier/issues/70), actions GitHub) et PR
  [#73](https://github.com/lothngassa/bouclier/pull/73) (ferme
  [#72](https://github.com/lothngassa/bouclier/issues/72), lecture de l'email original).
- **Deuxième passe** : `main` au commit `6335aea`, après les deux correctifs. Sept outils sur 224
  fichiers en 42 s. Verdict : **SHIP**, aucun constat bloquant.

![Première page du rapport CybeDefend de la deuxième passe : 0 constat bloque, 10 points d'entrée revus, aucune faille prouvée ouverte, 2 des 4 constats des scanners écartés par le tri](cybedefend/audit-verdict.png)

Rapport complet de la deuxième passe, page entière :
[cybedefend/audit-report.png](cybedefend/audit-report.png).

## Verdict

**SHIP.** Après les deux correctifs, la politique par défaut du tableau de bord, « Block critical
and high findings », ne bloque plus aucun constat : la commande se termine avec le code 0.

| Origine (deuxième passe)                 | Constats | Critique | Élevé | Moyen | Faible |
| ---------------------------------------- | -------: | -------: | ----: | ----: | -----: |
| Scanners, après tri (gardés)             |        2 |        0 |     0 |     0 |      2 |
| Scanner IA, failles prouvées ouvertes    |        0 |        0 |     0 |     0 |      0 |
| Scanner IA, pistes non prouvées          |        3 |        0 |     0 |     0 |      3 |
| **Total ouvert dans le tableau de bord** |    **5** |    **0** | **0** | **0** |  **5** |

Les 2 constats gardés sont ceux de poutine sur `pnpm/action-setup`, jugés théoriques ; les 3
pistes sont décrites plus bas. Le tri en écarte 2 (`dependabot-cooldown`). Aucun secret, aucune
dépendance vulnérable (119 paquets lus).

### Première passe : SHIP, 14 à corriger

**SHIP, 14 à corriger.** Aucune faille critique ou élevée n'est prouvée par un test : le
verdict n'est donc pas NOT YET. La politique par défaut du tableau de bord, « Block critical and
high findings », bloque toutefois 12 constats de sévérité élevée, tous dans les workflows GitHub :
la commande se termine avec le code 1 et la page du rapport titre « is not ready to ship ».

| Origine                                  | Constats | Critique |  Élevé | Moyen | Faible |
| ---------------------------------------- | -------: | -------: | -----: | ----: | -----: |
| Scanners, après tri (gardés)             |       14 |        0 |     12 |     0 |      2 |
| Scanner IA, failles prouvées             |        2 |        0 |      0 |     2 |      0 |
| Scanner IA, pistes non prouvées          |        4 |        0 |      0 |     0 |      4 |
| **Total ouvert dans le tableau de bord** |   **20** |    **0** | **12** | **2** |  **6** |

Sévérités du tableau de bord. Les 7 constats écartés par le tri ne comptent pas (voir plus bas).
Aucun secret, aucune dépendance vulnérable.

## Les scanners

Première passe : sept outils ont tourné sur 205 fichiers, dans des conteneurs jetables, sur une copie en lecture
seule du dépôt.

| Outil        | Version | Domaine                    | Résultat                            | Durée |
| ------------ | ------- | -------------------------- | ----------------------------------- | ----: |
| Opengrep     | 1.33.1  | code                       | 0 constat                           |  21 s |
| Trivy        | 0.76.1  | dépendances (avec SBOM)    | 0 avis de sécurité, 116 paquets lus |  84 s |
| Trivy config | 0.76.1  | infrastructure as code     | 0 constat                           |   3 s |
| Gitleaks     | 8.30.1  | secrets                    | 0 secret                            |   1 s |
| zizmor       | 1.31.1  | CI/CD                      | 19 constats                         |   2 s |
| poutine      | 1.1.6   | CI/CD                      | 2 constats                          |   2 s |
| OWASP Noir   | 1.5.0   | points d'entrée (contexte) | 4 points d'entrée vus               |   2 s |

Deuxième passe, mêmes outils sur 224 fichiers en 42 s : Opengrep 0 constat (25 s), Trivy 0 avis
de sécurité et 119 paquets lus (2 s), Trivy config 0 (3 s), Gitleaks 0 secret (1 s), zizmor 2
constats (1 s), poutine 2 constats (2 s), OWASP Noir 4 points d'entrée vus (2 s).

Sans objet ici : Trivy image (aucune image nommée), Bandit (pas de Python), gosec et govulncheck
(pas de Go), Brakeman (pas de Rails), Checkov (pas d'infrastructure as code).

## Les points d'entrée revus

Le scanner IA a dressé la carte à partir du code (Noir n'en voyait que 4) et revu chaque ligne,
de l'entrée jusqu'au dernier appel. Les pages ne lisent rien côté serveur (ni paramètres d'URL, ni
cookies, ni en-têtes) : elles n'ont pas de ligne à elles. Carte complète :
[.cybedefend/audit/map.md](../../.cybedefend/audit/map.md).

| Point d'entrée                                       | Qui peut l'appeler                      | Verdict                                                                         |
| ---------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------- |
| `POST /api/v1/analyses`                              | tout visiteur, sans compte              | 2 failles prouvées, corrigées par #73 ; 2 pistes                                |
| `GET /api/v1/domains/{domain}`                       | tout visiteur, sans compte              | sain : domaine validé, appels vers des résolveurs fixes uniquement              |
| `GET /api/v1/rules`                                  | tout visiteur                           | sain : catalogue constant                                                       |
| Rapport et test de domaine rendus dans le navigateur | tout visiteur                           | sain : échappement de React, aucun HTML injecté, liens constants                |
| `apps/web/next.config.ts` (en-têtes)                 | quiconque charge une page               | sain ; `script-src 'unsafe-inline'` reste un durcissement possible              |
| `.github/workflows/ci.yml`                           | toute PR, y compris d'un fork           | sain : `pull_request`, `contents: read`, aucun secret ; actions épinglées (#74) |
| `.github/workflows/deploy-smoke.yml`                 | statut Vercel, mainteneur               | sain : URL passée par l'environnement ; actions épinglées (#74)                 |
| `.github/workflows/security.yml`                     | toute PR, push, tâche hebdomadaire      | sain ; actions épinglées (#74)                                                  |
| `scripts/` (smoke, garde des secrets, commitlint)    | le développeur ou la CI                 | sain : outils lancés par leur propre opérateur                                  |
| `.claude/hooks/`                                     | Claude Code sur le poste du développeur | sain : ils refusent, ils ne donnent aucun droit                                 |

## Constats retenus

### Bloquants à la première passe : actions GitHub non épinglées (12, élevé, zizmor), corrigés

Chaque action est appelée par une étiquette mobile (`actions/checkout@v7`, `pnpm/action-setup@v6`,
`actions/setup-node@v7`, `github/codeql-action/*@v4`) : si une étiquette est déplacée, la CI
exécute un autre code sans que le dépôt change. L'impact reste limité (`contents: read`, aucun
secret dans les workflows), mais c'est la menace « chaîne d'approvisionnement » du
[modèle de menaces](threat-model.md). Lignes : `ci.yml` 21, 22, 23 ; `deploy-smoke.yml` 44, 48 ;
`security.yml` 18, 31, 32, 34, 48, 49, 53.

Correctif, fusionné : PR [#74](https://github.com/lothngassa/bouclier/pull/74) (ferme #70). Chaque action
est épinglée sur l'empreinte de son commit, la version en commentaire, et Dependabot continue de
la mettre à jour. Chaque `checkout` passe aussi `persist-credentials: false`. Mesuré avec les
images de l'audit : zizmor passe de 20 constats sur `main` (13 actions non épinglées depuis
l'ajout de `upload-artifact` par #66) à 2, les deux `dependabot-cooldown` écartés plus bas.

Les 2 constats faibles de poutine (`pnpm/action-setup`, éditeur non vérifié sur la Marketplace)
restent ouverts : l'épinglage limite le risque, il ne change pas l'éditeur. Ils ne bloquent pas.
À la deuxième passe, ils sont jugés théoriques, priorité très basse : l'action est figée sur un
commit, et les jobs qui l'appellent n'ont que `contents: read`, sans secret.

### Prouvés par un test, vus par aucun scanner (2, moyen), corrigés

Le premier adversaire du modèle de menaces est le fraudeur, qui écrit l'email que la victime colle
dans Bouclier. Deux façons de lui cacher le texte que le destinataire lit, prouvées sur le
scénario 02 (boîte mail du vrai fournisseur piratée, seul le RIB change) :

| Faille                                                                                                                                                                                       | Où                                           | Mesure (email original, objet neutre)       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------- |
| Dans un email `multipart/alternative`, Bouclier lit la partie texte brut ; un client mail affiche la partie HTML. Le fraudeur met un texte anodin dans l'une et le nouveau RIB dans l'autre. | `packages/core/src/parsing/raw-email.ts:118` | « Aucun signal majeur détecté. », 0 sur 100 |
| `stripBlocks` reconnaît « style » et « script » comme préfixes : une balise ordinaire comme `<stylebox>`, dont le texte s'affiche, fait disparaître tout ce qui suit.                        | `packages/core/src/parsing/raw-email.ts:145` | « Aucun signal majeur détecté. », 0 sur 100 |

Le même message en texte brut donne « Stop. Ne payez pas. », 73 sur 100 (BCL-IBAN-002 « Le RIB a
changé », BCL-IBAN-004, BCL-MSG-001). Avec l'objet d'origine (« mise à jour RIB »), les deux
variantes donnent « Vérifiez avant de payer. », 25 sur 100. Deux mesures identiques, Node 26.7.0.

Correctif, fusionné : PR [#73](https://github.com/lothngassa/bouclier/pull/73) (ferme #72). Toutes les
parties texte d'un email en plusieurs parties sont lues, seuls les vrais éléments `style` et
`script` sont retirés, et la même relecture a fermé trois variantes : `</style >` fermé avec une
espace, une dernière partie sans frontière finale, un jeu de caractères inconnu (piste 1
ci-dessous). Cinq tests de preuve, rouges avant le correctif et verts après, entrent dans `main`
avec lui. Après correctif, chaque variante donne « Stop. Ne payez pas. », 73 sur 100.

### Pistes non prouvées (4 à la première passe, 3 ouvertes, faible)

Elles partent au tableau de bord comme notes qui ne bloquent pas, chacune avec le fait qui
manquait à la preuve :

1. **Jeu de caractères inconnu** (`raw-email.ts:91`) : un corps en base64 annoncé en
   `charset=utf-8x` est analysé tel quel, encodé ; mesuré à 0 sur 100 au lieu de 73. Reste à
   savoir si un client mail affiche ce message. Fermée quand même par la PR #73 : le corps est
   décodé en UTF-8.
2. **IBAN extrait par l'IA cru sur parole** (`pipeline.ts:205`) : une consigne cachée dans une
   facture pourrait faire répondre le RIB habituel. La preuve demande un vrai modèle ; l'IA n'est
   pas active en production.
3. **Limite de débit sur `x-forwarded-for`** (`apps/web/src/server/http.ts:18`) : sur Vercel, la
   plateforme réécrit cet en-tête ; à revoir si l'application quitte Vercel.
4. **Coût de l'IA par visiteur** (`analyses/route.ts:17`) : avec l'IA active, une facture de 4 Mo
   part au modèle à chaque analyse, borne de 20 analyses par minute et par adresse IP. Plafond de
   dépense à fixer avant d'activer la clé.

## Constats écartés (7 à la première passe, 2 à la deuxième)

À la deuxième passe, les 5 `artipacked` ont disparu : chaque `checkout` passe
`persist-credentials: false` (#74). Restent les 2 `dependabot-cooldown`, écartés pour la même
raison qu'à la première passe.

Chacun reste dans le tableau de bord avec le statut « ignored » et sa raison ; on peut le rouvrir.

| Constats | Outil                                       | Raison                                                                                                                                                                                                                                                                                                                       |
| -------: | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|        5 | zizmor `artipacked` (`persist-credentials`) | Au commit audité, aucun workflow ne publiait d'artefact (`upload-artifact` : 0 occurrence) et tous ont `contents: read` : le jeton laissé par `checkout` ne permettait que de lire un dépôt public. #66 a depuis ajouté un artefact (le rapport Playwright) : la PR #74 ferme ces constats par `persist-credentials: false`. |
|        2 | zizmor `dependabot-cooldown`                | Dependabot ne fait qu'ouvrir des PR, soumises à la CI et à une relecture ; les versions majeures sont ignorées (`.github/dependabot.yml`, lignes 13 à 15).                                                                                                                                                                   |

## Ce qui est versionné, et ce qui ne l'est pas

- Versionnés : ce rapport, ses captures, et `.cybedefend/audit/` (la carte, le dernier audit et
  les verdicts du tri), point de départ du prochain `/cybedefend`.
- Jamais versionnés : `.cybedefend/out/` (sorties brutes des scanners) et `.cybedefend/config.json`
  (identifiant du projet dans le tableau de bord local).
- Les cinq tests de preuve (`packages/core/src/parsing/raw-email.security.test.ts`) sont entrés
  dans `main` avec leur correctif (#73).

## Refaire l'audit

```bash
npx skills add CybeDefend/cybedefend -g
```

Puis, dans Claude Code ouvert à la racine du dépôt : `/cybedefend`. Il faut Docker en marche ; le
premier lancement télécharge environ 6 Go d'images. Sous Windows, le skill installé par lien
symbolique (`~/.claude/skills/cybedefend`) ne lance rien : ses scripts comparent leur chemin
réel à celui du lien. Les appeler par `~/.agents/skills/cybedefend/scripts/...` règle le problème.
