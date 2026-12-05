/**
 * Doublures déterministes des ports et scénarios de référence, partagés par les tests,
 * la démonstration et la documentation. Entreprise et domaines entièrement fictifs.
 */
import type { DnsFacts, MessageReview, PaymentRequest } from "../model/types.ts";
import type { EngineDependencies, MessageReviewer } from "../ports/index.ts";

export const FIXED_NOW = new Date("2026-12-05T10:00:00Z");
const daysBefore = (days: number) => new Date(FIXED_NOW.getTime() - days * 86_400_000).toISOString();

export const SUPPLIER = {
  name: "Atelier Lumen Impression",
  domain: "lumen-impression.fr",
  iban: "FR76 3000 4008 1700 0102 9384 779",
} as const;

export const DNS_FIXTURES: Readonly<Record<string, DnsFacts & { ageDays: number }>> = {
  "lumen-impression.fr": {
    exists: true,
    mx: true,
    spf: { present: true, record: "v=spf1 include:_spf.mail.example -all", policy: "strict" },
    dmarc: { present: true, record: "v=DMARC1; p=reject", policy: "reject" },
    ageDays: 4012,
  },
  "lumen-impresslon.fr": {
    exists: true,
    mx: true,
    spf: { present: false },
    dmarc: { present: false },
    ageDays: 3,
  },
};

export function fixtureDependencies(overrides: Partial<EngineDependencies> = {}): EngineDependencies {
  return {
    dns: {
      inspect: (domain) => {
        const facts = DNS_FIXTURES[domain];
        if (!facts) {
          return Promise.resolve({
            exists: false,
            mx: false,
            spf: { present: false },
            dmarc: { present: false },
          });
        }
        const { ageDays: _ignored, ...dns } = facts;
        return Promise.resolve(dns);
      },
    },
    registry: {
      registeredAt: (domain) => {
        const facts = DNS_FIXTURES[domain];
        return Promise.resolve(facts ? daysBefore(facts.ageDays) : null);
      },
    },
    clock: { now: () => FIXED_NOW },
    isSimulated: (domain) => domain in DNS_FIXTURES,
    ...overrides,
  };
}

export function stubReviewer(review: Partial<MessageReview> = {}): MessageReviewer {
  return {
    review: () =>
      Promise.resolve({
        signals: [],
        summary: "Résumé de test.",
        actions: [],
        extracted: { iban: null, amount: null, supplierName: null },
        ...review,
      }),
  };
}

export const SCENARIO_REQUESTS = {
  /** Domaine sosie récent, réponse détournée vers Gmail, IBAN lituanien, urgence. */
  fakeSupplier: {
    supplier: SUPPLIER,
    email: {
      from: "Service Comptabilité Lumen <compta@lumen-impresslon.fr>",
      replyTo: "lumen.direction.finance@gmail.com",
      subject: "URGENT - Changement de coordonnées bancaires",
      body: [
        "Bonjour Sophie,",
        "",
        "Suite à un audit interne, notre banque a changé. Merci d'utiliser dès aujourd'hui nos nouvelles coordonnées pour le règlement de la facture F-2026-118 d'un montant de 48 320,00 €.",
        "",
        "Nouvel IBAN : LT66 3999 0482 7193 6450",
        "",
        "Le virement doit impérativement partir aujourd'hui pour éviter des pénalités de retard. Pour des raisons de confidentialité liées à l'audit, merci de ne pas appeler nos bureaux : je reste joignable uniquement par email.",
        "",
        "Bien cordialement,",
        "Marc Delorme",
        "Directeur administratif et financier",
      ].join("\n"),
    },
  },
  /** La vraie facture : bon domaine, bon IBAN, ton normal. */
  genuineInvoice: {
    supplier: SUPPLIER,
    email: {
      from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
      subject: "Facture F-2026-121 - Brochures salon décembre",
      body: [
        "Bonjour,",
        "",
        "Veuillez trouver ci-joint la facture F-2026-121 correspondant à l'impression des brochures pour votre salon de décembre, pour un montant de 2 340,00 € TTC.",
        "",
        "Règlement à 30 jours sur notre compte habituel : FR76 3000 4008 1700 0102 9384 779.",
        "",
        "Merci pour votre confiance et à bientôt,",
        "L'équipe Lumen",
      ].join("\n"),
    },
  },
  /** Boîte mail du vrai fournisseur piratée : tout est authentique, sauf le RIB. */
  hijackedMailbox: {
    supplier: SUPPLIER,
    email: {
      from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
      subject: "RE: Facture F-2026-121 - mise à jour RIB",
      body: [
        "Bonjour Sophie,",
        "",
        "Petite précision concernant la facture F-2026-121 : nous venons de changer de banque, le paiement est donc à effectuer sur notre nouveau compte ci-dessous. L'ancien compte sera clôturé à la fin de la semaine.",
        "",
        "IBAN : FR76 1695 8000 0152 9173 6401 871",
        "",
        "Merci beaucoup et bonne journée,",
        "L'équipe Lumen",
      ].join("\n"),
    },
  },
} as const satisfies Record<string, PaymentRequest>;
