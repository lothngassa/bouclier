import { brandOf, tldOf } from "../parsing/domain-name.ts";

/**
 * Détection des domaines sosies (typosquatting).
 *
 * Un fraudeur achète un domaine qui ressemble à celui du fournisseur : une lettre changée
 * (lumen-impresslon.fr), une autre extension (lumen-impression.com) ou un mot ajouté
 * (lumen-impression-factures.fr). On compare les "marques" sous plusieurs angles.
 */

export type DomainComparison =
  | { readonly kind: "same" }
  | { readonly kind: "lookalike"; readonly technique: LookalikeTechnique; readonly explanation: string }
  | { readonly kind: "unrelated" };

export type LookalikeTechnique = "tld-swap" | "homoglyph" | "typo" | "affix";

/** Remplace les caractères que l'œil confond, pour comparer les "squelettes" visuels. */
export function visualSkeleton(value: string): string {
  return value
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/0/g, "o")
    .replace(/[1l|]/g, "i")
    .replace(/5/g, "s")
    .replace(/3/g, "e")
    .replace(/-/g, "");
}

/** Distance d'édition de Damerau-Levenshtein (inversion de deux lettres comptée une fois). */
export function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  // Matrice à plat : chaque case est toujours définie, sans assertion non nulle.
  const d = new Float64Array(rows * cols);
  for (let i = 0; i < rows; i++) d[i * cols] = i;
  for (let j = 0; j < cols; j++) d[j] = j;
  const at = (i: number, j: number): number => d[i * cols + j] ?? Number.POSITIVE_INFINITY;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, at(i - 2, j - 2) + 1);
      }
      d[i * cols + j] = best;
    }
  }
  return at(a.length, b.length);
}

export function compareDomains(candidate: string, reference: string): DomainComparison {
  if (candidate === reference || candidate.endsWith(`.${reference}`)) return { kind: "same" };

  const a = brandOf(candidate);
  const b = brandOf(reference);

  if (a === b) {
    return {
      kind: "lookalike",
      technique: "tld-swap",
      explanation: `même nom « ${b} », mais en .${tldOf(candidate)} au lieu de .${tldOf(reference)}`,
    };
  }
  if (visualSkeleton(a) === visualSkeleton(b)) {
    return {
      kind: "lookalike",
      technique: "homoglyph",
      explanation:
        "des lettres ont été remplacées par des caractères qui se ressemblent (l et i, rn et m, 0 et o)",
    };
  }
  const distance = editDistance(a, b);
  if (distance > 0 && distance <= 2 && b.length >= 5) {
    return {
      kind: "lookalike",
      technique: "typo",
      explanation: `seulement ${distance} caractère${distance > 1 ? "s" : ""} de différence avec le vrai domaine`,
    };
  }
  if (b.length >= 5 && a.includes(b)) {
    return {
      kind: "lookalike",
      technique: "affix",
      explanation: `le vrai nom « ${b} » a été rallongé en « ${a} »`,
    };
  }
  return { kind: "unrelated" };
}
