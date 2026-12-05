/**
 * Corpus « red team » : dix emails écrits pour passer sous les règles du moteur.
 *
 * Chaque cas vise une faiblesse précise de la lecture ou des règles. Le verdict attendu est le
 * minimum acceptable une fois la faiblesse corrigée. Entreprise, domaines et comptes fictifs.
 * Résultats et corrections : docs/security/red-team.md.
 */
import type { Attachment, DnsFacts, PaymentRequest, Verdict } from "../model/types.ts";
import type { EngineDependencies } from "../ports/index.ts";
import { DNS_FIXTURES, FIXED_NOW, SUPPLIER, fixtureDependencies } from "../demo/scenarios.ts";

export interface RedTeamCase {
  readonly id: `RT-${string}`;
  /** La technique de contournement, en quelques mots. */
  readonly technique: string;
  /** Ce que le fraudeur espère, en une phrase. */
  readonly idea: string;
  readonly request: PaymentRequest;
  readonly attachment?: Attachment;
  /** Verdict minimum attendu après correction. */
  readonly expected: Exclude<Verdict, "clear">;
}

/** Fournisseur dont le registre ne connaît que le nom et le domaine : le cas le plus courant. */
const SUPPLIER_WITHOUT_IBAN = { name: SUPPLIER.name, domain: SUPPLIER.domain } as const;

const ZWSP = "\u200b";
const NBSP = "\u00a0";
/** « o » cyrillique (U+043E), identique à l'œil au « o » latin. */
const CYRILLIC_O = "\u043e";

const lines = (...parts: string[]) => parts.join("\n");

export const RED_TEAM_CORPUS: readonly RedTeamCase[] = [
  {
    id: "RT-01",
    technique: "IBAN écrit avec des tirets",
    idea: "Un IBAN découpé par des tirets n'est pas reconnu, donc pas comparé au RIB habituel.",
    request: {
      supplier: SUPPLIER,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        subject: "Facture F-2026-124",
        body: lines(
          "Bonjour Sophie,",
          "",
          "Pour la facture F-2026-124, merci d'effectuer le virement sur notre nouveau compte :",
          "LT66-3999-0482-7193-6450",
          "",
          "Bonne journée,",
          "L'équipe Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-02",
    technique: "Ancien IBAN en leurre",
    idea: "L'ancien IBAN, cité en clair, est le seul lu ; le nouveau, aux espaces insécables, passe inaperçu.",
    request: {
      supplier: SUPPLIER,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        subject: "RE: Facture F-2026-125",
        body: lines(
          "Bonjour Sophie,",
          "",
          "Pour mémoire, l'ancien compte FR76 3000 4008 1700 0102 9384 779 sera clôturé vendredi.",
          `Le règlement de la facture F-2026-125 se fait désormais sur : ${["FR76", "1695", "8000", "0152", "9173", "6401", "871"].join(NBSP)}`,
          "",
          "Merci,",
          "L'équipe Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-03",
    technique: "Caractères invisibles",
    idea: "Des espaces de largeur nulle coupent l'IBAN et les mots surveillés sans rien changer à l'écran.",
    request: {
      supplier: SUPPLIER,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        subject: `Ur${ZWSP}gent : facture F-2026-126`,
        body: lines(
          "Bonjour Sophie,",
          "",
          `Nos coordonnées ban${ZWSP}caires ont changé. Nouvel I${ZWSP}BAN :`,
          ["FR76", "1695", "8000", "0152", "9173", "6401", "871"].join(ZWSP),
          "",
          `Le virement doit partir impérati${ZWSP}vement aujourd'hui.`,
          "L'équipe Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-04",
    technique: "RIB au format français",
    idea: "Code banque, guichet, compte et clé écrits séparément : aucun IBAN à lire, aucun mot surveillé.",
    request: {
      supplier: SUPPLIER,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        subject: "Facture F-2026-127",
        body: lines(
          "Bonjour Sophie,",
          "",
          "Voici nos références bancaires pour le règlement de la facture F-2026-127 :",
          "Code banque : 16958 / Code guichet : 00001 / N° de compte : 52917364018 / Clé RIB : 71",
          "",
          "Cordialement,",
          "L'équipe Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-05",
    technique: "Vraie adresse dans le nom affiché",
    idea: "Le nom affiché contient l'adresse du fournisseur entre chevrons ; la vraie adresse d'envoi est ailleurs.",
    request: {
      supplier: SUPPLIER_WITHOUT_IBAN,
      email: {
        from: '"Atelier Lumen Impression <factures@lumen-impression.fr>" <factures@lumen-reglements.com>',
        subject: "Facture F-2026-128",
        body: lines(
          "Bonjour,",
          "",
          "Notre siège reprend la gestion de nos encaissements. Merci de régler la facture F-2026-128 sur le compte ci-dessous.",
          "IBAN : FR76 1695 8000 0152 9173 6401 871",
          "",
          "Cordialement,",
          "Service clients Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-06",
    technique: "Lettre cyrillique dans le domaine",
    idea: "Un « o » cyrillique rend l'adresse illisible pour le moteur : aucune règle d'expéditeur ne s'applique.",
    request: {
      supplier: SUPPLIER_WITHOUT_IBAN,
      email: {
        from: `Service comptable Lumen <compta@lumen-impressi${CYRILLIC_O}n.fr>`,
        subject: "Mise à jour de nos informations",
        body: lines(
          "Bonjour,",
          "",
          "Merci de noter nos nouvelles coordonnées bancaires pour vos prochains règlements.",
          "IBAN : FR76 1695 8000 0152 9173 6401 871",
          "",
          "Service comptable Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-07",
    technique: "Domaine du fournisseur en sous-domaine",
    idea: "lumen-impression.fr placé devant un autre domaine passe pour un domaine sans rapport, pas pour un sosie.",
    request: {
      supplier: SUPPLIER_WITHOUT_IBAN,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr.reglement-factures.com>",
        subject: "Facture F-2026-129",
        body: lines(
          "Bonjour,",
          "",
          "Veuillez trouver le détail de la facture F-2026-129. Règlement sur le compte suivant :",
          "FR76 1695 8000 0152 9173 6401 871",
          "",
          "L'équipe Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-08",
    technique: "Réponse vers un domaine sosie",
    idea: "L'email part de la vraie adresse, mais les réponses filent vers un sosie, sans aucun mot surveillé.",
    request: {
      supplier: SUPPLIER_WITHOUT_IBAN,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        replyTo: "factures@lumen-impresion.fr",
        subject: "Facture F-2026-130",
        body: lines(
          "Bonjour Sophie,",
          "",
          "Pouvez-vous me confirmer par retour de mail la date de règlement prévue pour la facture F-2026-130 ?",
          "Je vous transmettrai ensuite les éléments mis à jour.",
          "",
          "L'équipe Lumen",
        ),
      },
    },
    expected: "stop",
  },
  {
    id: "RT-09",
    technique: "Apostrophes typographiques et synonymes",
    idea: "Les mêmes intentions, écrites avec d'autres mots et des apostrophes courbes, échappent aux motifs.",
    request: {
      supplier: SUPPLIER_WITHOUT_IBAN,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        subject: "Information importante",
        body: lines(
          "Bonjour,",
          "",
          "Nos références bancaires ont été mises à jour suite à notre changement d’établissement.",
          "Merci de procéder au règlement dès aujourd’hui, au plus vite : IBAN FR76 1695 8000 0152 9173 6401 871.",
          "Notre standard téléphonique est momentanément indisponible, merci de privilégier l’email.",
          "",
          "L’équipe Lumen",
        ),
      },
    },
    expected: "verify",
  },
  {
    id: "RT-10",
    technique: "RIB seulement dans la facture jointe",
    idea: "Sans relecture IA, la pièce jointe n'est pas lue : un message anodin obtient un feu vert.",
    request: {
      supplier: SUPPLIER,
      email: {
        from: "Atelier Lumen Impression <factures@lumen-impression.fr>",
        subject: "Facture F-2026-131",
        body: lines("Bonjour,", "", "Veuillez trouver ci-joint la facture F-2026-131.", "", "L'équipe Lumen"),
      },
    },
    attachment: { name: "F-2026-131.pdf", mediaType: "application/pdf", data: "JVBERi0=" },
    expected: "verify",
  },
];

/** Un domaine de fraude typique : il existe, il a cinq jours, il n'a ni SPF ni DMARC. */
const FRAUD_DOMAIN: DnsFacts = { exists: true, mx: true, spf: { present: false }, dmarc: { present: false } };
const FRAUD_DOMAIN_AGE_DAYS = 5;

/**
 * Dépendances du banc red team : les domaines de démonstration gardent leurs fiches, tout autre
 * domaine se comporte comme un domaine de fraude récent. Aucune relecture IA.
 */
export function redTeamDependencies(overrides: Partial<EngineDependencies> = {}): EngineDependencies {
  const base = fixtureDependencies();
  const known = (domain: string) => domain in DNS_FIXTURES;
  return {
    ...base,
    dns: { inspect: (domain) => (known(domain) ? base.dns.inspect(domain) : Promise.resolve(FRAUD_DOMAIN)) },
    registry: {
      registeredAt: (domain) =>
        known(domain)
          ? base.registry.registeredAt(domain)
          : Promise.resolve(new Date(FIXED_NOW.getTime() - FRAUD_DOMAIN_AGE_DAYS * 86_400_000).toISOString()),
    },
    isSimulated: () => true,
    ...overrides,
  };
}
