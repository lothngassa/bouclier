import { describe, expect, it } from "vitest";
import { findInText, originalSlice, searchable } from "./text.ts";

describe("texte cherchable", () => {
  it("retire les invisibles et simplifie espaces et apostrophes", () => {
    expect(searchable("ur\u200bgent\u00a0aujourd\u2019hui").text).toBe("urgent aujourd'hui");
  });

  it("garde la position d'origine de chaque caractère", () => {
    const raw = "a\u200bb\u00a0c";
    const s = searchable(raw);
    expect(s.origin).toEqual([0, 2, 3, 4]);
    expect(originalSlice(raw, s, 1, 3)).toBe("b\u00a0");
  });

  it("cite le passage tel qu'il est écrit dans le message", () => {
    expect(findInText("Virement im\u200bpératif dès aujourd\u2019hui", /dès aujourd'hui/i)).toBe(
      "dès aujourd\u2019hui",
    );
    expect(findInText("Rien à signaler", /urgent/i)).toBeNull();
  });
});
