import { describe, expect, it } from "vitest";
import type { Finding } from "../model/types.ts";
import { AI_RISK_CAP, noisyOr, riskScore, verdictFor } from "./scoring.ts";

const f = (weight: number, source: Finding["source"] = "rule"): Finding => ({
  ruleId: "BCL-TEST",
  category: "iban",
  severity: "high",
  title: "t",
  detail: "d",
  weight,
  source,
});

describe("noisyOr", () => {
  it("vaut 0 sans constat et reste borné à 1", () => {
    expect(noisyOr([])).toBe(0);
    expect(noisyOr([1, 1])).toBe(1);
    expect(noisyOr([2])).toBe(1);
  });
  it("combine sans dépendre de l'ordre", () => {
    expect(noisyOr([0.5, 0.5])).toBeCloseTo(0.75);
    expect(noisyOr([0.1, 0.6, 0.3])).toBeCloseTo(noisyOr([0.6, 0.3, 0.1]));
  });
});

describe("riskScore", () => {
  it("plafonne la contribution de l'IA (ADR-0003)", () => {
    const aiOnly = riskScore([f(0.45, "ai"), f(0.45, "ai"), f(0.45, "ai"), f(0.45, "ai")]);
    expect(aiOnly).toBe(Math.round(AI_RISK_CAP * 100));
    expect(verdictFor(aiOnly)).not.toBe("stop");
  });
  it("un changement de RIB seul suffit à arrêter le paiement", () => {
    expect(verdictFor(riskScore([f(0.6)]))).toBe("stop");
  });
});

describe("verdictFor", () => {
  it.each([
    [0, "clear"],
    [19, "clear"],
    [20, "verify"],
    [54, "verify"],
    [55, "stop"],
    [100, "stop"],
  ] as const)("score %i => %s", (score, verdict) => {
    expect(verdictFor(score)).toBe(verdict);
  });
});
