import type { Finding } from "@bouclier/core";
import { describe, expect, it } from "vitest";
import { annotationsOf, segment } from "./highlight.ts";

const finding = (quote: string, field: "body" | "from" = "body"): Finding => ({
  ruleId: "BCL-T",
  category: "message",
  severity: "high",
  title: "t",
  detail: "d",
  weight: 0.3,
  source: "rule",
  evidence: { field, quote },
});

describe("segment", () => {
  it("entoure les citations dans l'ordre du texte, sans tenir compte de la casse", () => {
    const anns = annotationsOf([finding("URGENT"), finding("IBAN")]);
    const parts = segment("Nouvel iban, c'est urgent.", "body", anns);
    expect(parts.map((p) => [p.text, p.annotation?.n])).toEqual([
      ["Nouvel ", undefined],
      ["iban", 2],
      [", c'est ", undefined],
      ["urgent", 1],
      [".", undefined],
    ]);
  });

  it("ignore les citations absentes, d'un autre champ ou qui se chevauchent", () => {
    const anns = annotationsOf([finding("abc"), finding("bcd"), finding("zzz"), finding("abc", "from")]);
    const parts = segment("abcdef", "body", anns);
    expect(parts.map((p) => p.text)).toEqual(["abc", "def"]);
  });
});
