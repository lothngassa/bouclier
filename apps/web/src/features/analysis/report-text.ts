import { analyzeIban, type Category, type Finding, type IbanInfo, noisyOr, riskScore } from "@bouclier/core";

/*
 * Textes et chiffres dérivés du rapport, sans rendu : testés à part, partagés par l'atelier.
 */

export const CATEGORY_LABEL: Record<Category, string> = {
  iban: "Compte bancaire",
  sender: "Expéditeur",
  domain: "Domaine",
  message: "Message",
};

export const CATEGORY_ORDER: readonly Category[] = ["iban", "sender", "domain", "message"];

export const isAlert = (f: Finding) => f.severity !== "pass";

export const plural = (count: number, word: string, words = `${word}s`) =>
  `${count} ${count > 1 ? words : word}`;

/**
 * Titre d'un constat repris au milieu d'une phrase : seule sa première lettre baisse, et un
 * titre qui s'ouvre sur un sigle reste tel quel (« IBAN invalide »), comme dans le moteur (#56).
 */
export function inSentence(title: string): string {
  if (/^\p{Lu}{2,}(?!\p{Ll})/u.test(title)) return title;
  return title.charAt(0).toLowerCase() + title.slice(1);
}

/** « 8 ms » sous la seconde, « 1,2 s » au-delà (virgule décimale). */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

/** Nombre de signaux d'alerte par contrôle, dans l'ordre du téléphone de référence. */
export function alertsByCategory(findings: readonly Finding[]) {
  return CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABEL[category],
    alerts: findings.filter((f) => f.category === category && isAlert(f)).length,
  }));
}

/**
 * Part des règles et part de l'IA dans l'indice. Les règles se combinent seules (OU
 * probabiliste) ; l'IA s'ajoute ensuite, plafonnée par le moteur (ADR-0003). La part de l'IA
 * est donc l'écart entre l'indice complet et celui des règles seules.
 */
export function riskShares(findings: readonly Finding[]) {
  const rules = Math.round(100 * noisyOr(findings.filter((f) => f.source === "rule").map((f) => f.weight)));
  return { rules, ai: Math.max(0, riskScore(findings) - rules) };
}

/** IBAN masqué : premier groupe et deux derniers, comme on les lit dans l'email. */
export function maskIban(formatted: string): string {
  const groups = formatted.trim().split(/\s+/);
  return groups.length > 3 ? `${groups[0]} •••• ${groups.slice(-2).join(" ")}` : formatted;
}

export interface IbanRow {
  readonly label: string;
  readonly before: string;
  readonly after: string;
  readonly changed: boolean;
  readonly mono: boolean;
}

/** Compte payé d'habitude face au compte demandé : pays, banque, IBAN masqué. */
export function ibanComparison(reference: string, requested: IbanInfo): IbanRow[] {
  const before = analyzeIban(reference);
  const bank = (info: IbanInfo) => info.bankName ?? "non identifiée";
  return [
    {
      label: "Pays",
      before: before.countryName,
      after: requested.countryName,
      changed: before.country !== requested.country,
      mono: false,
    },
    {
      label: "Banque",
      before: bank(before),
      after: bank(requested),
      changed: before.bankCode !== requested.bankCode,
      mono: false,
    },
    {
      label: "IBAN",
      before: maskIban(before.formatted),
      after: maskIban(requested.formatted),
      changed: before.normalized !== requested.normalized,
      mono: true,
    },
  ];
}
