import type { IbanInfo } from "../model/types.ts";
import { originalSlice, searchable } from "./text.ts";

/** Longueur officielle de l'IBAN par pays (registre SWIFT), pour les pays les plus fréquents. */
const IBAN_LENGTHS: Readonly<Record<string, number>> = {
  AD: 24,
  AE: 23,
  AT: 20,
  BE: 16,
  BG: 22,
  CH: 21,
  CI: 28,
  CM: 27,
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
  HK: 16,
  HR: 21,
  HU: 28,
  IE: 22,
  IS: 26,
  IT: 27,
  LI: 21,
  LT: 20,
  LU: 20,
  LV: 21,
  MA: 28,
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
  SN: 28,
  TN: 24,
  TR: 26,
  UA: 29,
};

const COUNTRY_NAMES: Readonly<Record<string, string>> = {
  AD: "Andorre",
  AE: "Émirats arabes unis",
  AT: "Autriche",
  BE: "Belgique",
  BG: "Bulgarie",
  CH: "Suisse",
  CI: "Côte d'Ivoire",
  CM: "Cameroun",
  CY: "Chypre",
  CZ: "Tchéquie",
  DE: "Allemagne",
  DK: "Danemark",
  EE: "Estonie",
  ES: "Espagne",
  FI: "Finlande",
  FR: "France",
  GB: "Royaume-Uni",
  GI: "Gibraltar",
  GR: "Grèce",
  HK: "Hong Kong",
  HR: "Croatie",
  HU: "Hongrie",
  IE: "Irlande",
  IS: "Islande",
  IT: "Italie",
  LI: "Liechtenstein",
  LT: "Lituanie",
  LU: "Luxembourg",
  LV: "Lettonie",
  MA: "Maroc",
  MC: "Monaco",
  MT: "Malte",
  NL: "Pays-Bas",
  NO: "Norvège",
  PL: "Pologne",
  PT: "Portugal",
  RO: "Roumanie",
  SE: "Suède",
  SI: "Slovénie",
  SK: "Slovaquie",
  SM: "Saint-Marin",
  SN: "Sénégal",
  TN: "Tunisie",
  TR: "Turquie",
  UA: "Ukraine",
};

/** Codes banque français courants (5 premiers chiffres du BBAN). */
const FRENCH_BANKS: Readonly<Record<string, string>> = {
  "20041": "La Banque Postale",
  "30002": "LCL",
  "30003": "Société Générale",
  "30004": "BNP Paribas",
  "30066": "CIC",
  "16958": "Qonto",
};

export function normalizeIban(raw: string): string {
  return raw.replace(/[\s.-]/g, "").toUpperCase();
}

export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, "$1 ").trim();
}

export function countryName(code: string): string {
  return COUNTRY_NAMES[code] ?? code;
}

/** Reste de la division par 97 d'un grand nombre écrit en base 10, calculé par morceaux. */
function mod97(digits: string): number {
  let rest = 0;
  for (const ch of digits) rest = (rest * 10 + Number(ch)) % 97;
  return rest;
}

/** Vérifie un IBAN selon la norme ISO 13616 : format, longueur du pays, clé de contrôle. */
export function analyzeIban(raw: string): IbanInfo {
  const normalized = normalizeIban(raw);
  const country = normalized.slice(0, 2);
  const base = {
    normalized,
    formatted: formatIban(normalized),
    country,
    countryName: countryName(country),
  };

  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(normalized)) {
    return { ...base, valid: false, reason: "Le format ne correspond pas à un IBAN." };
  }
  const expected = IBAN_LENGTHS[country];
  if (expected !== undefined && normalized.length !== expected) {
    return {
      ...base,
      valid: false,
      reason: `Un IBAN ${base.countryName} compte ${expected} caractères, celui-ci en compte ${normalized.length}.`,
    };
  }
  const rearranged = normalized.slice(4) + normalized.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  if (mod97(digits) !== 1) {
    return {
      ...base,
      valid: false,
      reason: "La clé de contrôle est fausse : l'IBAN a été modifié ou mal recopié.",
    };
  }

  if (country === "FR" || country === "MC") {
    const bankCode = normalized.slice(4, 9);
    const bankName = FRENCH_BANKS[bankCode];
    return { ...base, valid: true, bankCode, ...(bankName ? { bankName } : {}) };
  }
  return { ...base, valid: true };
}

export interface IbanMatch {
  /** Texte exact trouvé dans le message (avec ses espaces), pour l'annoter. */
  readonly raw: string;
  readonly normalized: string;
}

/** Groupes de quatre séparés par une espace, un tiret ou un point (ou rien). */
const IBAN_IN_TEXT = /\b[A-Z]{2}\d{2}(?:[ .-]?[A-Z0-9]{4}){2,7}(?:[ .-]?[A-Z0-9]{1,4})?\b/gi;

/**
 * Trouve les IBAN écrits dans un texte libre, dans l'ordre d'apparition et sans doublon.
 * La recherche ignore les caractères invisibles et les espaces insécables ; la citation rendue
 * reste celle du message. Un groupement par tirets ou points n'est retenu que pour un pays
 * connu, pour ne pas prendre une référence de facture pour un IBAN.
 */
export function findIbans(text: string): IbanMatch[] {
  const s = searchable(text);
  const seen = new Set<string>();
  const found: IbanMatch[] = [];
  for (const match of s.text.matchAll(IBAN_IN_TEXT)) {
    const normalized = normalizeIban(match[0]);
    if (normalized.length < 15 || seen.has(normalized)) continue;
    if (/[.-]/.test(match[0]) && IBAN_LENGTHS[normalized.slice(0, 2)] === undefined) continue;
    seen.add(normalized);
    found.push({ raw: originalSlice(text, s, match.index, match.index + match[0].length), normalized });
  }
  return found;
}
