# Bouclier

**Un second regard sur chaque RIB, avant le virement.**

Bouclier relit la demande de paiement qu'une PME vient de recevoir : l'expéditeur, son domaine, le compte bancaire et le message. Il rend un verdict clair, explique chaque signal, surligne dans l'email les passages en cause et donne la marche à suivre.

[![CI](https://github.com/lothngassa/bouclier/actions/workflows/ci.yml/badge.svg)](https://github.com/lothngassa/bouclier/actions/workflows/ci.yml)
[![Sécurité](https://github.com/lothngassa/bouclier/actions/workflows/security.yml/badge.svg)](https://github.com/lothngassa/bouclier/actions/workflows/security.yml)

**[Essayer Bouclier](https://bouclier-jet.vercel.app/analyser)** | [Site](https://bouclier-jet.vercel.app) | [Architecture](docs/architecture/README.md) | [Décisions](docs/adr/README.md) | [Sécurité](docs/security/threat-model.md)

## En images

Captures de la production, thème sombre, sur le scénario de démonstration 01 (le faux fournisseur).

<p align="center">
  <img src="docs/captures/vue-d-ensemble-ordinateur-sombre.png" alt="Vue d'ensemble de Bouclier sur ordinateur, en thème sombre : menu à gauche, trois chiffres de démonstration en tête, puis un anneau de risque à 99 sur 100 avec le badge STOP rouge et « Ne payez pas. », la liste des demandes récentes avec leur verdict et la courbe d'évolution des verdicts." width="860">
</p>

<p align="center">
  <img src="docs/captures/rapport-stop-scenario-01-ordinateur-sombre.png" alt="Rapport du scénario 01 sur ordinateur, en thème sombre : anneau de risque à 99 sur 100, badge STOP, « Ne payez pas. », 11 signaux d'alerte répartis en compte bancaire, expéditeur, domaine et message, puis l'encadré « Que faire maintenant » avec ses cinq consignes et le début de « Pourquoi ce verdict »." width="860">
</p>

<p align="center">
  <img src="docs/captures/verdict-stop-telephone-sombre.png" alt="Verdict sur téléphone, en thème sombre : anneau de risque à 99 sur 100, badge STOP, « Ne payez pas. », le résumé des signaux, le lien « Le virement est déjà parti ? Procédure d'urgence », les quatre catégories de signaux et la barre d'onglets en bas de l'écran." width="320">
</p>

## Le problème

Un fraudeur se fait passer pour un fournisseur et annonce un « nouveau RIB ». L'email est crédible, la facture aussi. La comptable paie, et l'argent part sur le compte du fraudeur.

- **516 millions d'euros** ont été détournés en France en 2025 par la fraude par manipulation, dont la substitution d'IBAN fait partie : **+34 %** sur l'année. ([Banque de France, rapport 2025 de l'Observatoire de la sécurité des moyens de paiement](https://www.banque-france.fr/system/files/2026-09/Rapport_2025_de_l_OSMP.pdf), p. 24)
- La fraude au **faux fournisseur (faux RIB)** est la tentative de fraude la plus citée par les entreprises visées au cours des douze derniers mois : **42 %** d'entre elles l'ont subie. ([Odoxa pour Allianz Trade, _La fraude en entreprise_, juin 2026](https://www.odoxa.fr/wp-content/uploads/2026/06/Odoxa-pour-Allianz-Trade-La-fraude-en-entreprise-16-juin-2026.pdf), diapositive 9)

Depuis octobre 2025, la banque vérifie, au moment du virement, que le nom saisi correspond au titulaire du compte (même rapport, p. 4). Ce contrôle ne lit pas l'email : il ne voit ni le domaine sosie, ni la pression sur les délais, ni que le RIB a changé. Bouclier intervient avant, sur le message lui-même.

## Ce que fait Bouclier

La comptable colle l'email reçu (champ par champ, ou l'email original avec ses en-têtes), indique le fournisseur habituel (nom, domaine, IBAN) et peut joindre la facture en PDF ou en image. Bouclier mène alors l'enquête, étape par étape, sous ses yeux :

| Étape           | Ce que Bouclier vérifie                                                                                                                                                                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Compte bancaire | L'IBAN est-il valide (clé ISO 13616) ? Est-ce celui que l'on paie d'habitude ? Dans le même pays, à la même banque ? Un RIB français écrit en clair est reconnu et converti.                                                                                                 |
| Expéditeur      | Domaine sosie du fournisseur (extension changée, lettre cyrillique, faute de frappe, mot ajouté, sous-domaine), messagerie gratuite, réponses détournées, fausse adresse dans le nom affiché, authentification refusée (SPF, DKIM, DMARC) quand l'email original est fourni. |
| Domaine         | Le domaine existe-t-il ? Depuis quand ? Est-il protégé contre l'usurpation (SPF, DMARC) ?                                                                                                                                                                                    |
| Message         | Annonce d'un nouveau RIB, urgence, dissuasion d'appeler, prétexte exceptionnel (audit, fusion), facture jointe dont le RIB n'a pas été lu.                                                                                                                                   |

Le score de risque, sur 100, donne l'un de trois verdicts ; les constats qui l'ont fait monter sont listés en dessous, chacun avec son poids :

| Score sur 100 | Verdict                          |
| ------------- | -------------------------------- |
| 55 et plus    | **Stop. Ne payez pas.**          |
| de 20 à 54    | **Vérifiez avant de payer.**     |
| moins de 20   | **Aucun signal majeur détecté.** |

Un verdict favorable porte toujours la mention « Ce résultat ne garantit pas l'absence de fraude » : Bouclier ne voit que ce qu'on lui montre. Quand un constat s'appuie sur un passage de l'email, ce passage est surligné ; le plan d'action est un texte fixe, relu, qu'aucun email ne peut réécrire (« Appelez le fournisseur au numéro de votre fichier ou d'une ancienne facture, jamais celui de cet email. »). Le rapport s'imprime.

Autour de l'analyse :

- **[Vue d'ensemble](https://bouclier-jet.vercel.app/vue-d-ensemble)** : le tableau de bord de l'application, marqué « Démonstration ». Les trois demandes du fournisseur fictif y sont réellement analysées par le moteur ; seule la courbe des verdicts sur 30 jours est une série de démonstration.
- **[Tester mon domaine](https://bouclier-jet.vercel.app/domaine)** : peut-on envoyer un faux email au nom de votre entreprise ? Une note de A à F, lue dans le DNS public, et les enregistrements à ajouter pour corriger.
- **[Catalogue des règles](https://bouclier-jet.vercel.app/regles)** : chaque règle, ce qu'elle vérifie et la fraude qu'elle déjoue, généré depuis le code du moteur.
- **[J'ai déjà payé](https://bouclier-jet.vercel.app/urgence)** : les cinq gestes à faire tout de suite, à commencer par demander à sa banque le rappel des fonds.

## Trois scénarios à rejouer

L'atelier d'analyse propose trois cas prêts à lancer, autour d'un fournisseur fictif, Atelier Lumen Impression. Les domaines de la démonstration sont fictifs, servis sans réseau et marqués « simulés » à l'écran : aucun vrai domaine n'est jamais accusé.

| Scénario                 | Ce qu'il montre                                                                                     | Verdict, sans IA               |
| ------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------ |
| 01 Le faux fournisseur   | Domaine sosie créé il y a trois jours, réponses envoyées vers Gmail, IBAN lituanien, urgence, audit | Stop, 99 sur 100, 11 signaux   |
| 02 La boîte mail piratée | Le vrai domaine, un ton normal : seul le RIB change, et la banque avec lui                          | Stop, 73 sur 100, 3 signaux    |
| 03 La vraie facture      | Le bon domaine, le RIB habituel                                                                     | Aucun signal majeur, 0 sur 100 |

Scores mesurés avec le moteur 1.2.0, règles seules ; la relecture par l'IA ne peut que les faire monter, ses signaux s'ajoutant à ceux des règles. Le deuxième cas est l'angle mort des contrôles habituels : le domaine est authentique, seul le compte a changé.

## Comment ça marche

```mermaid
flowchart LR
  lecture["Lecture<br/>de l'email"] --> iban["Compte<br/>bancaire"] --> exp["Expéditeur"] --> dom["Domaine<br/>DNS et RDAP"] --> msg["Message<br/>règles, puis IA"] --> verdict["Verdict<br/>score noisy-OR"]
  classDef step fill:#1168bd,stroke:#0b4884,color:#ffffff
  class lecture,iban,exp,dom,msg,verdict step
```

Chaque étape émet ses constats dès qu'ils tombent ; l'API les diffuse en flux NDJSON et l'interface affiche l'enquête réelle, pas une animation. Quatre principes, chacun consigné dans une décision d'architecture :

- **Les règles décident, l'IA explique** ([ADR-0003](docs/adr/0003-l-ia-explique-les-regles-decident.md)). L'email est écrit par le fraudeur : il ne doit jamais pouvoir dicter le verdict. Claude relit le message et la facture quand une clé d'API est configurée, mais sa part du score est plafonnée à 50, sous le seuil d'arrêt de 55. Il peut ajouter des signaux, jamais en retirer ; le titre et les consignes ne viennent jamais de lui. Sans clé, les 19 règles tournent seules.
- **Des vérifications passives** ([ADR-0002](docs/adr/0002-verifications-passives.md)). Bouclier ne lit que des informations publiques, le DNS par DNS-over-HTTPS et la date de création des domaines par RDAP, sans jamais contacter l'expéditeur. Il ne conserve rien.
- **Un score explicable** ([ADR-0004](docs/adr/0004-score-noisy-or.md)). Chaque constat a un poids ; ils se combinent en noisy-OR : un seul signal fort suffit, plusieurs signaux faibles s'additionnent sans dépasser 100, et l'ordre ne compte pas.
- **Un moteur pur au centre** ([ADR-0001](docs/adr/0001-monorepo-hexagonal.md)). Le moteur n'a aucune dépendance et ne fait aucun appel réseau : le DNS, le registre et l'IA lui sont fournis par des adaptateurs, et remplacés par des doublures dans les tests.

L'architecture complète, en diagrammes C4, est dans [docs/architecture](docs/architecture/README.md).

## Les 19 règles

| Règle                                                                 | Famille         | Ce qu'elle repère                                | Gravité maximale |
| --------------------------------------------------------------------- | --------------- | ------------------------------------------------ | ---------------- |
| [`BCL-IBAN-001`](https://bouclier-jet.vercel.app/regles#BCL-IBAN-001) | Compte bancaire | IBAN invalide                                    | Critique         |
| [`BCL-IBAN-002`](https://bouclier-jet.vercel.app/regles#BCL-IBAN-002) | Compte bancaire | Changement de RIB                                | Critique         |
| [`BCL-IBAN-003`](https://bouclier-jet.vercel.app/regles#BCL-IBAN-003) | Compte bancaire | Compte dans un autre pays                        | Élevé            |
| [`BCL-IBAN-004`](https://bouclier-jet.vercel.app/regles#BCL-IBAN-004) | Compte bancaire | Changement de banque                             | Moyen            |
| [`BCL-SND-001`](https://bouclier-jet.vercel.app/regles#BCL-SND-001)   | Expéditeur      | Domaine sosie                                    | Critique         |
| [`BCL-SND-002`](https://bouclier-jet.vercel.app/regles#BCL-SND-002)   | Expéditeur      | Domaine inconnu pour ce fournisseur              | Élevé            |
| [`BCL-SND-003`](https://bouclier-jet.vercel.app/regles#BCL-SND-003)   | Expéditeur      | Messagerie gratuite                              | Élevé            |
| [`BCL-SND-004`](https://bouclier-jet.vercel.app/regles#BCL-SND-004)   | Expéditeur      | Réponse détournée                                | Élevé            |
| [`BCL-SND-005`](https://bouclier-jet.vercel.app/regles#BCL-SND-005)   | Expéditeur      | Authentification de l'email                      | Critique         |
| [`BCL-SND-006`](https://bouclier-jet.vercel.app/regles#BCL-SND-006)   | Expéditeur      | Chemin de retour divergent                       | Moyen            |
| [`BCL-SND-007`](https://bouclier-jet.vercel.app/regles#BCL-SND-007)   | Expéditeur      | Adresse trompeuse dans le nom affiché            | Critique         |
| [`BCL-DOM-001`](https://bouclier-jet.vercel.app/regles#BCL-DOM-001)   | Domaine         | Domaine inexistant                               | Critique         |
| [`BCL-DOM-002`](https://bouclier-jet.vercel.app/regles#BCL-DOM-002)   | Domaine         | Domaine récent                                   | Critique         |
| [`BCL-DOM-003`](https://bouclier-jet.vercel.app/regles#BCL-DOM-003)   | Domaine         | Domaine sans protection                          | Moyen            |
| [`BCL-MSG-001`](https://bouclier-jet.vercel.app/regles#BCL-MSG-001)   | Message         | Annonce d'un changement de coordonnées bancaires | Moyen            |
| [`BCL-MSG-002`](https://bouclier-jet.vercel.app/regles#BCL-MSG-002)   | Message         | Pression sur le délai                            | Moyen            |
| [`BCL-MSG-003`](https://bouclier-jet.vercel.app/regles#BCL-MSG-003)   | Message         | Dissuasion de vérifier                           | Moyen            |
| [`BCL-MSG-004`](https://bouclier-jet.vercel.app/regles#BCL-MSG-004)   | Message         | Prétexte exceptionnel                            | Moyen            |
| [`BCL-MSG-005`](https://bouclier-jet.vercel.app/regles#BCL-MSG-005)   | Message         | Pièce jointe non lue                             | Moyen            |

Le registre unique des règles est [`packages/core/src/rules/registry.ts`](packages/core/src/rules/registry.ts) : la page du catalogue et l'API en sont générées.

## API publique

Sans authentification. L'analyse et le test de domaine sont limités en débit par adresse IP ; les erreurs suivent le format `application/problem+json` (RFC 9457).

```bash
# Catalogue des règles et version du moteur
curl https://bouclier-jet.vercel.app/api/v1/rules

# Note d'usurpabilité d'un domaine, de A à F, et correctifs DNS
curl https://bouclier-jet.vercel.app/api/v1/domains/votre-domaine.fr

# Analyse d'une demande de paiement : une ligne JSON par étape, par constat, puis le rapport
curl -N -X POST https://bouclier-jet.vercel.app/api/v1/analyses \
  -H "content-type: application/json" \
  -d '{"supplier":{"domain":"lumen-impression.fr","iban":"FR76 3000 4008 1700 0102 9384 779"},
       "email":{"from":"compta@lumen-impresslon.fr","subject":"Nouveau RIB",
       "body":"Bonjour, notre banque change. Nouvel IBAN : LT66 3999 0482 7193 6450. Merci de payer au plus vite."}}'
```

Sans relecture par l'IA, la dernière requête renvoie 20 lignes, dont 7 constats, et se termine par le rapport : « Stop. Ne payez pas. », 98 sur 100. Le contrat d'entrée est le schéma zod de [`apps/web/src/server/schemas.ts`](apps/web/src/server/schemas.ts).

## Qualité et sécurité

- **Tests.** Vitest sur le moteur, les adaptateurs et les gardes de l'API. La CI échoue si la couverture du moteur passe sous 90 % des lignes, des fonctions et des instructions, ou sous 85 % des branches.
- **Red team.** Dix emails de fraude écrits pour passer sous les règles, chacun devenu un test, avec les résultats avant et après correction : [rapport du red team](docs/security/red-team.md).
- **Modèle de menaces STRIDE.** Chaque menace a sa mesure, et chaque mesure sa preuve : un test, un en-tête ou une limite. [Modèle de menaces](docs/security/threat-model.md).
- **Injection de prompt.** L'email est encadré comme donnée non fiable, la sortie de l'IA est contrainte par un schéma, un résumé qui rassure à tort est écarté, une citation inventée est ignorée.
- **Site et API.** Content-Security-Policy sans aucun domaine tiers, HSTS, `X-Frame-Options: DENY` ; corps de requête borné à 4,5 Mo et validé par zod, limitation de débit.
- **À chaque pull request.** Format, lint typé strict, types, tests et couverture, build, smoke test sur le build de production ; recherche de secrets dans tout l'historique (gitleaks), audit des dépendances, analyse statique CodeQL.
- **À chaque mise en production.** Un workflow rejoue les pages, l'API et les trois scénarios contre l'URL publique.
- **Dans le dépôt.** `main` n'accepte que des pull requests fusionnées par rebase après une CI verte ; les crochets locaux bloquent un secret ou un message de commit non conventionnel.

Une vulnérabilité se signale en privé : voir [SECURITY.md](SECURITY.md).

## Démarrer en local

Prérequis : Node.js 22 et pnpm 12, par exemple via Corepack.

```bash
git clone https://github.com/lothngassa/bouclier.git
cd bouclier
corepack enable
pnpm install
pnpm dev
```

L'application tourne sur http://localhost:3000, avec les 19 règles. Pour activer la relecture par Claude, créez `apps/web/.env.local` :

```bash
ANTHROPIC_API_KEY=votre-clé
```

| Commande                           | Effet                                                        |
| ---------------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                         | Application web en développement                             |
| `pnpm check`                       | Format, lint, types, tests et build : ce que vérifie la CI   |
| `pnpm test:coverage`               | Tests et couverture du moteur                                |
| `pnpm smoke http://localhost:3000` | Pages, API et trois scénarios contre une instance qui tourne |

## Le dépôt

```text
apps/web            Application Next.js : pages, API /api/v1, racine de composition
packages/core       Le moteur : lecture, règles, score, pipeline ; sans dépendance
packages/infra      Les adaptateurs : DNS-over-HTTPS, RDAP, relecture par Claude
docs/architecture   Architecture C4
docs/adr            Décisions d'architecture
docs/security       Modèle de menaces et red team
docs/pitch          Scripts du duel, de la démo et de la finale, chiffres et leurs sources
scripts             Smoke test, garde-fou contre les secrets, crochet de commit
CLAUDE.md, .claude  Consignes, garde-fous testés, skills et agents des sessions Claude Code
```

Next.js 16, React 19, TypeScript strict, Tailwind CSS 4, zod, SDK Anthropic, Vitest, Turborepo et pnpm ; déployé sur Vercel.

## Contribuer

Chaque changement part d'un ticket et arrive par une pull request : le cycle complet, les commandes et la façon d'ajouter une règle sont dans [CONTRIBUTING.md](CONTRIBUTING.md). L'historique des versions du moteur est dans le [CHANGELOG](CHANGELOG.md). Les sessions Claude Code suivent [CLAUDE.md](CLAUDE.md) ; hooks, skills et agents sont décrits dans [.claude/README.md](.claude/README.md).

---

Projet de la Vibe Coding Arena II, Arena 3 Cyber. Sous [licence MIT](LICENSE).
