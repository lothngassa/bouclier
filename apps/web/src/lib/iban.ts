// Vérifications IBAN 100 % locales : aucune donnée bancaire ne quitte le serveur.

const IBAN_LENGTHS: Record<string, number> = {
  AD: 24,
  AT: 20,
  BE: 16,
  BG: 22,
  CH: 21,
  CY: 28,
  CZ: 24,
  DE: 22,
  DK: 18,
  EE: 20,
  ES: 24,
  FI: 18,
  FR: 27,
  GB: 22,
  GI: 23,
  GR: 27,
  HR: 21,
  HU: 28,
  IE: 22,
  IS: 26,
  IT: 27,
  LI: 21,
  LT: 20,
  LU: 20,
  LV: 21,
  MC: 27,
  MT: 31,
  NL: 18,
  NO: 15,
  PL: 28,
  PT: 25,
  RO: 24,
  SE: 24,
  SI: 19,
  SK: 24,
  SM: 27,
  AE: 23,
  TR: 26,
  MA: 28,
  TN: 24,
  CI: 28,
  SN: 28,
  CM: 27,
  HK: 16,
  UA: 29,
};

const COUNTRY_NAMES: Record<string, string> = {
  FR: "France",
  DE: "Allemagne",
  ES: "Espagne",
  IT: "Italie",
  BE: "Belgique",
  NL: "Pays-Bas",
  LU: "Luxembourg",
  PT: "Portugal",
  GB: "Royaume-Uni",
  IE: "Irlande",
  CH: "Suisse",
  LT: "Lituanie",
  LV: "Lettonie",
  EE: "Estonie",
  PL: "Pologne",
  RO: "Roumanie",
  BG: "Bulgarie",
  CY: "Chypre",
  MT: "Malte",
  HR: "Croatie",
  SI: "Slovénie",
  SK: "Slovaquie",
  CZ: "Tchéquie",
  AT: "Autriche",
  HU: "Hongrie",
  GR: "Grèce",
  DK: "Danemark",
  SE: "Suède",
  FI: "Finlande",
  NO: "Norvège",
  MC: "Monaco",
  AD: "Andorre",
  GI: "Gibraltar",
  LI: "Liechtenstein",
  IS: "Islande",
  SM: "Saint-Marin",
  AE: "Émirats arabes unis",
  TR: "Turquie",
  MA: "Maroc",
  TN: "Tunisie",
  CI: "Côte d'Ivoire",
  SN: "Sénégal",
  CM: "Cameroun",
  HK: "Hong Kong",
  UA: "Ukraine",
};

// Codes banque français les plus courants (5 premiers chiffres du BBAN).
const FR_BANKS: Record<string, string> = {
  "30004": "BNP Paribas",
  "30003": "Société Générale",
  "30002": "LCL",
  "20041": "La Banque Postale",
  "30066": "CIC",
  "16958": "Qonto",
};

export type IbanInfo = {
  input: string;
  normalized: string;
  formatted: string;
  valid: boolean;
  reason?: string;
  country: string;
  countryName: string;
  bankCode?: string;
  bankName?: string;
};

export function normalizeIban(raw: string): string {
  return raw.replace(/[\s.-]/g, "").toUpperCase();
}

export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, "$1 ").trim();
}

function mod97(digits: string): number {
  let rest = 0;
  for (const ch of digits) rest = (rest * 10 + Number(ch)) % 97;
  return rest;
}

export function analyzeIban(raw: string): IbanInfo {
  const normalized = normalizeIban(raw);
  const country = normalized.slice(0, 2);
  const base: IbanInfo = {
    input: raw,
    normalized,
    formatted: formatIban(normalized),
    valid: false,
    country,
    countryName: COUNTRY_NAMES[country] ?? country,
  };

  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(normalized)) {
    return { ...base, reason: "Format d'IBAN invalide" };
  }
  const expected = IBAN_LENGTHS[country];
  if (expected && normalized.length !== expected) {
    return {
      ...base,
      reason: `Un IBAN ${base.countryName} fait ${expected} caractères, celui-ci en fait ${normalized.length}`,
    };
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  if (mod97(digits) !== 1) {
    return { ...base, reason: "Clé de contrôle fausse : l'IBAN a été modifié ou mal recopié" };
  }

  const info: IbanInfo = { ...base, valid: true };
  if (country === "FR" || country === "MC") {
    info.bankCode = normalized.slice(4, 9);
    info.bankName = FR_BANKS[info.bankCode];
  }
  return info;
}

/** Trouve les IBAN écrits dans un texte libre (email, facture). */
export function findIbans(text: string): string[] {
  const matches = text
    .toUpperCase()
    .match(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g);
  if (!matches) return [];
  return [...new Set(matches.map(normalizeIban))].filter((m) => m.length >= 15);
}
