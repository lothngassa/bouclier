// Scénarios de démonstration. Entreprise et domaines 100 % fictifs
// (vérifié : aucun de ces domaines n'existe). Les faits DNS de ces domaines
// sont simulés et clairement signalés comme tels dans l'interface.
import type { DomainFacts } from "./dns";

export type AnalyzeInput = {
  supplierName: string;
  supplierDomain: string;
  supplierIban: string;
  from: string;
  replyTo: string;
  subject: string;
  body: string;
  iban: string;
};

export type Scenario = {
  id: string;
  label: string;
  tag: string;
  input: AnalyzeInput;
};

const SUPPLIER = {
  supplierName: "Atelier Lumen Impression",
  supplierDomain: "lumen-impression.fr",
  supplierIban: "FR76 3000 4008 1700 0102 9384 779",
};

export const SCENARIOS: Scenario[] = [
  {
    id: "fraude",
    label: "Le faux fournisseur",
    tag: "Fraude classique",
    input: {
      ...SUPPLIER,
      from: "Service Comptabilité Lumen <compta@lumen-impresslon.fr>",
      replyTo: "lumen.direction.finance@gmail.com",
      subject: "URGENT - Changement de coordonnées bancaires",
      body: `Bonjour Sophie,

Suite à un audit interne, notre banque a changé. Merci d'utiliser dès aujourd'hui nos nouvelles coordonnées pour le règlement de la facture F-2026-118 d'un montant de 48 320,00 €.

Nouvel IBAN : LT66 3999 0482 7193 6450

Le virement doit impérativement partir aujourd'hui pour éviter des pénalités de retard. Pour des raisons de confidentialité liées à l'audit, merci de ne pas appeler nos bureaux : je reste joignable uniquement par email.

Bien cordialement,
Marc Delorme
Directeur administratif et financier`,
      iban: "",
    },
  },
  {
    id: "legit",
    label: "La vraie facture",
    tag: "Email légitime",
    input: {
      ...SUPPLIER,
      from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
      replyTo: "",
      subject: "Facture F-2026-121 - Brochures salon décembre",
      body: `Bonjour,

Veuillez trouver ci-joint la facture F-2026-121 correspondant à l'impression des brochures pour votre salon de décembre, pour un montant de 2 340,00 € TTC.

Règlement à 30 jours sur notre compte habituel : FR76 3000 4008 1700 0102 9384 779.

Merci pour votre confiance et à bientôt,
L'équipe Lumen`,
      iban: "",
    },
  },
  {
    id: "piratage",
    label: "La boîte mail piratée",
    tag: "Fraude subtile",
    input: {
      ...SUPPLIER,
      from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
      replyTo: "",
      subject: "RE: Facture F-2026-121 - mise à jour RIB",
      body: `Bonjour Sophie,

Petite précision concernant la facture F-2026-121 : nous venons de changer de banque, le paiement est donc à effectuer sur notre nouveau compte ci-dessous. L'ancien compte sera clôturé à la fin de la semaine.

IBAN : FR76 1695 8000 0152 9173 6401 871

Merci beaucoup et bonne journée,
L'équipe Lumen`,
      iban: "",
    },
  },
];

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

export const SIMULATED_DOMAINS: Record<string, DomainFacts> = {
  "lumen-impression.fr": {
    domain: "lumen-impression.fr",
    exists: true,
    mx: true,
    spf: { present: true, record: "v=spf1 include:_spf.mail.example -all", policy: "strict" },
    dmarc: { present: true, record: "v=DMARC1; p=reject", policy: "reject" },
    ageDays: 4012,
    createdAt: daysAgo(4012),
    simulated: true,
    errors: [],
  },
  "lumen-impresslon.fr": {
    domain: "lumen-impresslon.fr",
    exists: true,
    mx: true,
    spf: { present: false },
    dmarc: { present: false },
    ageDays: 3,
    createdAt: daysAgo(3),
    simulated: true,
    errors: [],
  },
};
