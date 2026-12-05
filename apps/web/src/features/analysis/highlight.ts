import type { EvidenceField, Finding } from "@bouclier/core";

export interface Annotation {
  readonly n: number;
  readonly finding: Finding;
}

export type Segment = { readonly text: string; readonly annotation?: Annotation };

/** Numérote les constats qui citent le message, dans l'ordre d'apparition des constats. */
export function annotationsOf(findings: readonly Finding[]): Annotation[] {
  return findings
    .filter((f) => f.evidence && f.severity !== "pass")
    .map((finding, i) => ({ n: i + 1, finding }));
}

/**
 * Découpe un champ du message en segments, en entourant la première occurrence de chaque
 * citation. Les chevauchements sont ignorés : la première annotation l'emporte.
 */
export function segment(text: string, field: EvidenceField, annotations: readonly Annotation[]): Segment[] {
  const lower = text.toLowerCase();
  const spans = annotations
    .filter((a) => a.finding.evidence?.field === field)
    .map((a) => {
      const quote = a.finding.evidence!.quote;
      const start = lower.indexOf(quote.toLowerCase());
      return { start, end: start + quote.length, annotation: a };
    })
    .filter((s) => s.start >= 0)
    .sort((a, b) => a.start - b.start);

  const out: Segment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start < cursor) continue;
    if (span.start > cursor) out.push({ text: text.slice(cursor, span.start) });
    out.push({ text: text.slice(span.start, span.end), annotation: span.annotation });
    cursor = span.end;
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor) });
  return out;
}
