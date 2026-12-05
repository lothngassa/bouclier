import { describe, expect, it } from "vitest";
import type { Finding } from "../model/types.ts";
import { HEADLINES, NO_GUARANTEE, fallbackSummary, playbook, summaryContradicts } from "./explain.ts";

describe("résumé de l'IA contre verdict des règles", () => {
  it("repère un résumé rassurant quand le verdict alerte", () => {
    for (const summary of [
      "Ce paiement est sûr.",
      "Vous pouvez le régler en toute confiance.",
      "La demande semble légitime, rien d’anormal.",
      "Aucun signal de fraude dans ce message.",
    ]) {
      expect(summaryContradicts("stop", summary), summary).toBe(true);
    }
  });

  it("laisse passer un résumé cohérent, et tout résumé quand le verdict est favorable", () => {
    expect(summaryContradicts("stop", "Le RIB a changé et le domaine imite celui du fournisseur.")).toBe(
      false,
    );
    expect(summaryContradicts("clear", "Ce paiement semble légitime.")).toBe(false);
  });
});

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
