import { describe, expect, it } from "vitest";
import { RULES, ruleCatalog, rulesForStage } from "./registry.ts";

describe("registre des règles", () => {
  it("chaque règle a un identifiant unique au bon format et une documentation complète", () => {
    for (const rule of RULES) {
      expect(rule.id).toMatch(/^BCL-(IBAN|SND|DOM|MSG)-\d{3}$/);
      expect(rule.checks.length).toBeGreaterThan(20);
      expect(rule.rationale.length).toBeGreaterThan(20);
    }
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
  });

  it("le catalogue public n'expose pas le code des règles", () => {
    const catalog = ruleCatalog();
    expect(catalog).toHaveLength(RULES.length);
    expect(catalog.every((r) => !("evaluate" in r))).toBe(true);
  });

  it("répartit les règles par étape", () => {
    const total = (["local", "domain", "message"] as const).reduce((n, s) => n + rulesForStage(s).length, 0);
    expect(total).toBe(RULES.length);
  });
});
