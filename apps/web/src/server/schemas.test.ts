import { describe, expect, it } from "vitest";
import { AnalysisRequestSchema } from "./schemas";

const refusal = "Fournissez au moins l'email reçu, l'email original, un IBAN ou une facture.";

describe("AnalysisRequestSchema", () => {
  it("refuse le formulaire envoyé vide, champs présents mais blancs", () => {
    const result = AnalysisRequestSchema.safeParse({
      supplier: {},
      email: { from: "", subject: "  ", body: "\n" },
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(refusal);
  });

  it("refuse un email original fait d'espaces", () => {
    expect(AnalysisRequestSchema.safeParse({ rawEmail: "  \n " }).success).toBe(false);
  });

  it("accepte un email dont un seul champ est rempli", () => {
    expect(
      AnalysisRequestSchema.safeParse({ email: { from: "", body: "Nouvel IBAN ci-joint" } }).success,
    ).toBe(true);
  });

  it("accepte un IBAN seul", () => {
    expect(AnalysisRequestSchema.safeParse({ iban: "DE89370400440532013000" }).success).toBe(true);
  });
});
