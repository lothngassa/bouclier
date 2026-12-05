# Politique de sécurité

Bouclier aide des PME à ne pas payer un faux fournisseur. Une faille dans Bouclier peut donc coûter de l'argent à ses utilisateurs : nous prenons chaque signalement au sérieux.

## Version prise en charge

Seule la version déployée sur [bouclier-jet.vercel.app](https://bouclier-jet.vercel.app), construite depuis la branche `main`, reçoit des correctifs.

## Signaler une vulnérabilité

**N'ouvrez pas d'issue publique.** Utilisez le signalement privé de GitHub : onglet **Security** du dépôt, puis **Report a vulnerability**, ou directement [ce formulaire](https://github.com/lothngassa/bouclier/security/advisories/new). Le signalement n'est visible que de vous et des mainteneurs.

Pour que nous puissions agir vite, indiquez :

- ce que la faille permet, et pour qui ;
- les étapes pour la reproduire : l'email ou la requête utilisés, le résultat obtenu, le résultat attendu ;
- la version du moteur, affichée en pied de page du site ;
- si vous en avez une, une piste de correction.

N'envoyez aucune donnée réelle d'entreprise : ni vrai email, ni vrai IBAN. Des exemples fictifs suffisent toujours.

## Ce qui nous intéresse en priorité

- **Un contournement du moteur** : un email de fraude qui obtient « Aucun signal majeur » ou « Vérifiez » alors qu'il devrait être arrêté. Pour Bouclier, c'est une faille, pas une simple erreur de détection.
- **Une injection de prompt** qui change le verdict, le score, le titre ou les consignes.
- **Une fuite** de la clé d'API ou du contenu analysé.
- **Un déni de service à faible coût** : une entrée courte qui bloque l'analyse (ReDoS), un corps qui contourne les limites.
- **Une faille web classique** sur le site ou l'API : XSS, contournement de la CSP, SSRF.

## Hors périmètre

- Les tests de charge et le déni de service par volume contre la production.
- L'ingénierie sociale et les attaques physiques.
- Les failles des services tiers (Vercel, GitHub, Anthropic, Cloudflare, Google, rdap.org) : signalez-les à leur éditeur.
- Les recommandations sans impact démontré.

## Règles de bonne conduite

Testez de préférence sur votre propre instance : le dépôt se lance en local en quelques minutes. Sur la production, restez sur des données fictives, sans dégrader le service pour les autres.

## Ce que nous faisons d'un signalement

1. Nous accusons réception et reproduisons le problème.
2. Nous écrivons le test qui le démontre, puis le correctif.
3. Nous publions le correctif et un avis de sécurité, en vous créditant si vous le souhaitez.

Les menaces déjà étudiées, leurs parades et les limites connues sont décrites dans le [modèle de menaces](docs/security/threat-model.md) et le [rapport de red team](docs/security/red-team.md).
