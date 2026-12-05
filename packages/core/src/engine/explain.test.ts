import { describe, expect, it } from "vitest";
import type { Finding } from "../model/types.ts";
import { HEADLINES, NO_GUARANTEE, fallbackSummary, playbook } from "./explain.ts";

const alert = (ruleId: string, title: string, weight: number): Finding => ({
  ruleId,
  category: "message",
  severity: "medium",
  title,
  detail: "d",
  weight,
  source: "rule",
});

describe("verdict favorable", () => {
  it("ne promet rien : titre décidé et mention de non-garantie", () => {
    expect(HEADLINES.clear).toBe("Aucun signal majeur détecté.");
    expect(playbook("clear", [])[0]).toContain(NO_GUARANTEE);
    expect(Object.values(HEADLINES).join(" ")).not.toMatch(/payable|rien d'anormal/i);
  });

  it("résume sans affirmer que tout correspond", () => {
    expect(fallbackSummary("clear", [])).toMatch(/Aucune règle n'a relevé de signal majeur/);
  });
});

describe("résumé sans IA", () => {
  it("accorde « signal » au singulier et au pluriel", () => {
    expect(fallbackSummary("verify", [alert("A", "Urgence", 0.3)])).toMatch(
      /^1 signal d'alerte, dont : urgence\./,
    );
    const two = [alert("A", "Urgence", 0.3), alert("B", "Nouveau RIB", 0.25)];
    expect(fallbackSummary("stop", two)).toMatch(/^2 signaux d'alerte, dont : urgence, nouveau rib\./);
  });
});
