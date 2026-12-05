# ADR-0002 : des vérifications passives, sur des informations publiques

- Statut : acceptée
- Décidée le 5 décembre 2026, mise en œuvre par le commit `3d162f6` (tickets #6 et #7)
- Consignée le 5 décembre 2026 (ticket #23)

## Contexte

Pour juger l'expéditeur d'une demande de paiement, on peut aller loin : sonder son serveur de messagerie pour savoir si l'adresse existe, visiter son site, lui écrire, interroger des bases de réputation payantes, ou garder chaque email analysé pour en tirer un historique.

Chacune de ces pistes a un prix. Sonder l'infrastructure de l'expéditeur, c'est agir chez un tiers sans son accord, et peut-être prévenir le fraudeur qu'on l'a repéré. Garder les emails, c'est stocker des données sensibles d'entreprise : factures, IBAN, noms de salariés. Dépendre d'un service payant, c'est une démo qui s'arrête quand le quota s'épuise.

## Décision

Bouclier ne fait que des **vérifications passives, en lecture seule, sur des informations publiques**, sans jamais contacter l'expéditeur ni son infrastructure :

1. **Le DNS public**, par DNS-over-HTTPS (RFC 8484) auprès de deux résolveurs publics, Cloudflare puis Google en secours : existence du domaine (NS), serveur de messagerie (MX), politiques SPF et DMARC (TXT).
2. **La date d'enregistrement du domaine**, par RDAP (RFC 9083), le successeur normalisé de WHOIS, via `rdap.org` qui redirige vers le registre compétent.
3. **Le message lui-même**, tel que l'utilisateur le fournit : adresses, en-tête `Authentication-Results` de l'email original, texte, IBAN.

Seuls des noms de domaine validés sortent vers ces services (`isValidDomain`). Chaque appel a un délai borné (3,5 s par requête DNS et par résolveur, 5 s pour RDAP) et une panne ne lève jamais d'erreur : l'étape « domaine » est marquée « DNS injoignable » et l'analyse continue avec les autres règles.

Bouclier ne conserve rien : aucune base de données, et les routes ne journalisent que leurs erreurs, jamais le contenu analysé. Une analyse vit le temps de la requête.

Pour la démonstration, une liste fermée de domaines fictifs est servie sans réseau et marquée « simulée » à l'écran, pour ne jamais accuser un vrai domaine.

## Conséquences

Ce que l'on gagne :

- **Aucune autorisation à demander, aucune trace laissée chez le fraudeur.** Bouclier lit ce que n'importe qui peut lire.
- **Le même code partout.** DNS-over-HTTPS passe par `fetch` : pas de module `dns` de Node, le même adaptateur tourne en local et sur Vercel.
- **Rien à protéger après coup.** Pas de stockage, donc pas de fuite d'historique possible.
- **Un test de domaine utile seul.** La note d'usurpabilité (A à F, `GET /api/v1/domains/{domain}`) ne lit que SPF et DMARC, comme le ferait un fraudeur avant d'usurper une adresse.

Ce que l'on accepte :

- **Une boîte mail piratée passe ces contrôles.** Domaine ancien, SPF et DMARC en ordre : tout est authentique, sauf le RIB. C'est la comparaison avec l'IBAN habituel du fournisseur qui l'arrête (scénario « boîte mail piratée » : Stop, 73 sur 100 sans IA).
- **Une dépendance aux résolveurs publics et aux registres.** Un registre qui ne publie pas la date de création laisse la règle de domaine récent muette.
- **Aucune mémoire entre deux analyses.** Le fournisseur habituel (nom, domaine, IBAN) est saisi à chaque fois.

Le contenu de l'email et de la facture jointe est transmis à l'API Claude quand une clé est configurée : c'est un sous-traitant, pas l'expéditeur, et ce choix fait l'objet de l'[ADR-0003](0003-l-ia-explique-les-regles-decident.md).

## Alternatives écartées

- **Le module `dns` de Node.** Indisponible hors de Node et non chiffré.
- **WHOIS sur le port 43.** Une réponse en texte libre, différente d'un registre à l'autre ; RDAP renvoie du JSON normalisé.
- **Sonder le serveur SMTP de l'expéditeur.** Actif, intrusif, et peu concluant : un serveur peut accepter n'importe quelle adresse.
- **Un historique des analyses côté serveur.** Utile pour repérer un RIB qui change, mais au prix d'une base de données sensible.

## Où le vérifier

- Résolveur DNS-over-HTTPS : [`packages/infra/src/dns/doh-resolver.ts`](../../packages/infra/src/dns/doh-resolver.ts)
- Registre RDAP : [`packages/infra/src/registry/rdap-registry.ts`](../../packages/infra/src/registry/rdap-registry.ts)
- Domaines fictifs de la démo : [`packages/infra/src/fixtures/fixture-decorators.ts`](../../packages/infra/src/fixtures/fixture-decorators.ts) et [`packages/core/src/demo/scenarios.ts`](../../packages/core/src/demo/scenarios.ts)
- Étape « domaine » qui se dégrade sans interrompre : [`packages/core/src/engine/pipeline.ts`](../../packages/core/src/engine/pipeline.ts), test « supporte un DNS injoignable » dans [`pipeline.test.ts`](../../packages/core/src/engine/pipeline.test.ts)
- Résolveur de secours et domaine invalide refusé sans appel réseau : [`packages/infra/src/infra.test.ts`](../../packages/infra/src/infra.test.ts)
- Note d'usurpabilité : [`packages/core/src/domain-grade/grade.ts`](../../packages/core/src/domain-grade/grade.ts)
