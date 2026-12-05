import { analyzeIban, type Finding } from "@bouclier/core";
import { describe, expect, it } from "vitest";
import {
  alertsByCategory,
  formatDuration,
  ibanComparison,
  inSentence,
  maskIban,
  riskShares,
} from "./report-text.ts";

const finding = (over: Partial<Finding>): Finding => ({
  ruleId: "BCL-TEST",
  category: "iban",
  severity: "high",
  title: "Test",
  detail: "",
  weight: 0.3,
  source: "rule",
  ...over,
});

describe("maskIban", () => {
  it("garde le premier groupe et les deux derniers", () => {
    expect(maskIban("FR76 3000 4008 1700 0102 9384 779")).toBe("FR76 •••• 9384 779");
    expect(maskIban("LT66 3999 0482 7193 6450")).toBe("LT66 •••• 7193 6450");
  });

  it("laisse tel quel un numéro trop court pour être masqué", () => {
    expect(maskIban("FR76 3000")).toBe("FR76 3000");
  });
});

describe("ibanComparison", () => {
  const reference = "FR76 3000 4008 1700 0102 9384 779";

  it("marque le pays, la banque et le compte qui changent", () => {
    const rows = ibanComparison(reference, analyzeIban("LT66 3999 0482 7193 6450"));
    expect(rows.map((r) => [r.label, r.before, r.after, r.changed])).toEqual([
      ["Pays", "France", "Lituanie", true],
      ["Banque", "BNP Paribas", "non identifiée", true],
      ["IBAN", "FR76 •••• 9384 779", "LT66 •••• 7193 6450", true],
    ]);
  });

  it("ne marque rien quand le compte est celui d'habitude", () => {
    const rows = ibanComparison(reference, analyzeIban(reference.replace(/ /g, "")));
    expect(rows.every((r) => !r.changed)).toBe(true);
  });

  it("garde le pays et signale la nouvelle banque d'un compte français", () => {
    const rows = ibanComparison(reference, analyzeIban("FR76 1695 8000 0152 9173 6401 871"));
    expect(rows.map((r) => r.changed)).toEqual([false, true, true]);
    expect(rows[1]?.after).toBe("Qonto");
  });
});

describe("riskShares", () => {
  it("chiffre la part des règles seules et l'apport de l'IA", () => {
    const rules = [finding({ weight: 0.6 }), finding({ weight: 0.35 })];
    expect(riskShares(rules)).toEqual({ rules: 74, ai: 0 });
    const withAi = [...rules, finding({ source: "ai", weight: 0.3 })];
    expect(riskShares(withAi)).toEqual({ rules: 74, ai: 8 });
  });

  it("ignore les contrôles passés, dont le poids est nul", () => {
    expect(riskShares([finding({ severity: "pass", weight: 0 })])).toEqual({ rules: 0, ai: 0 });
  });
});

describe("formatDuration", () => {
  it("écrit les millisecondes, puis les secondes avec une virgule", () => {
    expect(formatDuration(8)).toBe("8 ms");
    expect(formatDuration(1234)).toBe("1,2 s");
  });
});

describe("alertsByCategory", () => {
  it("compte les alertes de chaque contrôle, dans l'ordre du téléphone", () => {
    const counts = alertsByCategory([
      finding({ category: "sender" }),
      finding({ category: "sender" }),
      finding({ category: "domain", severity: "pass", weight: 0 }),
    ]);
    expect(counts.map((c) => [c.category, c.alerts])).toEqual([
      ["iban", 0],
      ["sender", 2],
      ["domain", 0],
      ["message", 0],
    ]);
  });
});

describe("inSentence", () => {
  it("baisse la première lettre, sauf devant un sigle", () => {
    expect(inSentence("Domaine sosie de lumen.fr")).toBe("domaine sosie de lumen.fr");
    expect(inSentence("IBAN invalide")).toBe("IBAN invalide");
    expect(inSentence("Nouveau RIB")).toBe("nouveau RIB");
  });
});
