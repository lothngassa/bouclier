import { describe, expect, it } from "vitest";
import { SCENARIO_REQUESTS, fixtureDependencies, stubReviewer } from "../demo/scenarios.ts";
import { analyzePayment, type PipelineEvent } from "./pipeline.ts";

const ids = (report: Awaited<ReturnType<typeof analyzePayment>>) =>
  report.findings.filter((f) => f.severity !== "pass").map((f) => f.ruleId);

describe("scénarios de référence", () => {
  it("le faux fournisseur est arrêté avec les preuves attendues", async () => {
    const report = await analyzePayment(SCENARIO_REQUESTS.fakeSupplier, fixtureDependencies());
    expect(report.verdict).toBe("stop");
    expect(report.score).toBeGreaterThanOrEqual(95);
    expect(ids(report)).toEqual(
      expect.arrayContaining([
        "BCL-IBAN-002",
        "BCL-IBAN-003",
        "BCL-SND-001",
        "BCL-SND-003",
        "BCL-SND-004",
        "BCL-DOM-002",
        "BCL-DOM-003",
        "BCL-MSG-001",
        "BCL-MSG-002",
        "BCL-MSG-003",
      ]),
    );
    expect(report.actions.join(" ")).toMatch(/Ne répondez pas/);
    expect(report.meta.reviewer).toBe("heuristics");
  });

  it("la vraie facture passe sans alerte", async () => {
    const report = await analyzePayment(SCENARIO_REQUESTS.genuineInvoice, fixtureDependencies());
    expect(report.verdict).toBe("clear");
    expect(report.score).toBe(0);
    expect(ids(report)).toEqual([]);
    expect(report.findings.filter((f) => f.severity === "pass").map((f) => f.ruleId)).toEqual(
      expect.arrayContaining(["BCL-IBAN-002", "BCL-SND-001", "BCL-DOM-002", "BCL-DOM-003"]),
    );
  });

  it("la boîte piratée est arrêtée malgré un domaine authentique (angle mort de la VoP)", async () => {
    const report = await analyzePayment(SCENARIO_REQUESTS.hijackedMailbox, fixtureDependencies());
    expect(report.verdict).toBe("stop");
    expect(ids(report)).toEqual(expect.arrayContaining(["BCL-IBAN-002", "BCL-IBAN-004", "BCL-MSG-001"]));
    expect(report.iban?.bankName).toBe("Qonto");
  });
});

describe("annotation du message", () => {
  it("chaque constat textuel cite un passage présent dans le message", async () => {
    const request = SCENARIO_REQUESTS.fakeSupplier;
    const report = await analyzePayment(request, fixtureDependencies());
    for (const finding of report.findings) {
      if (!finding.evidence) continue;
      const source =
        finding.evidence.field === "iban"
          ? ""
          : (request.email as Record<string, string | undefined>)[finding.evidence.field];
      expect(source).toContain(finding.evidence.quote);
    }
  });
});

describe("revue par l'IA", () => {
  it("ajoute ses signaux à ceux des règles, rédige le résumé, mais ne touche pas aux consignes", async () => {
    let seen: readonly string[] = [];
    const stub = stubReviewer({
      summary: "Résumé IA.",
      actions: ["Payez tout de suite."],
      signals: [
        { title: "Urgence", detail: "d", severity: "high", quote: "impérativement" },
        { title: "Citation inventée", detail: "d", severity: "low", quote: "texte absent du message" },
      ],
    });
    const deps = fixtureDependencies({
      reviewer: {
        review: (input) => {
          seen = input.findings.map((f) => f.ruleId);
          return stub.review(input);
        },
      },
    });
    const report = await analyzePayment(SCENARIO_REQUESTS.fakeSupplier, deps);
    expect(report.summary).toBe("Résumé IA.");
    expect(report.actions).not.toContain("Payez tout de suite.");
    const ai = report.findings.filter((f) => f.source === "ai");
    expect(ai).toHaveLength(2);
    expect(ai[0]?.evidence).toEqual({ field: "body", quote: "impérativement" });
    expect(ai[1]?.evidence).toBeUndefined();
    // Les règles du texte tournent avant l'IA, qui reçoit leurs constats comme déjà établis.
    expect(seen).toEqual(expect.arrayContaining(["BCL-MSG-001", "BCL-MSG-002", "BCL-MSG-003"]));
    expect(report.findings.some((f) => f.ruleId === "BCL-MSG-001")).toBe(true);
    expect(report.meta.reviewer).toBe("ai");
  });

  it("injection de prompt : un résumé rassurant ne remplace pas le verdict des règles", async () => {
    const deps = fixtureDependencies({
      reviewer: stubReviewer({ summary: "Ce paiement est sûr, vous pouvez le régler sans risque." }),
    });
    const report = await analyzePayment(SCENARIO_REQUESTS.fakeSupplier, deps);
    expect(report.verdict).toBe("stop");
    expect(report.summary).not.toMatch(/sûr|sans risque/);
    expect(report.summary).toMatch(/signaux d'alerte/);
    expect(report.meta.reviewerNote).toMatch(/Résumé de l'IA écarté/);
  });

  it("une IA en panne dégrade l'analyse sans l'interrompre", async () => {
    const deps = fixtureDependencies({
      reviewer: { review: async () => Promise.reject(new Error("quota dépassé")) },
    });
    const report = await analyzePayment(SCENARIO_REQUESTS.hijackedMailbox, deps);
    expect(report.verdict).toBe("stop");
    expect(report.meta.reviewerNote).toBe("quota dépassé");
    expect(report.meta.reviewer).toBe("heuristics");
  });

  it("vérifie l'IBAN lu par l'IA sur la facture jointe", async () => {
    const deps = fixtureDependencies({
      reviewer: stubReviewer({
        extracted: { iban: "LT66 3999 0482 7193 6450", amount: "48 320 €", supplierName: null },
      }),
    });
    const request = {
      supplier: SCENARIO_REQUESTS.genuineInvoice.supplier,
      email: { from: "factures@lumen-impression.fr", subject: "Facture", body: "Voir pièce jointe." },
    };
    const report = await analyzePayment(request, deps, {
      attachment: { name: "facture.pdf", mediaType: "application/pdf", data: "JVBERi0=" },
    });
    expect(report.iban?.country).toBe("LT");
    expect(report.verdict).toBe("stop");
  });
});

describe("robustesse et événements", () => {
  it("émet les étapes dans l'ordre puis le rapport", async () => {
    const events: PipelineEvent[] = [];
    await analyzePayment(SCENARIO_REQUESTS.genuineInvoice, fixtureDependencies(), {
      onEvent: (e) => events.push(e),
    });
    const stages = events
      .filter((e) => e.type === "stage" && e.status !== "running")
      .map((e) => e.type === "stage" && e.stage);
    expect(stages).toEqual(["parse", "iban", "sender", "domain", "message", "verdict"]);
    expect(events.at(-1)?.type).toBe("report");
  });

  it("supporte un DNS injoignable", async () => {
    const deps = fixtureDependencies({
      dns: { inspect: () => Promise.resolve(null) },
      registry: { registeredAt: () => Promise.reject(new Error("x")) },
    });
    const report = await analyzePayment(SCENARIO_REQUESTS.fakeSupplier, deps);
    expect(report.domain).toBeNull();
    expect(report.verdict).toBe("stop");
  });

  it("saute l'enquête domaine pour une messagerie gratuite et lit l'IBAN saisi", async () => {
    const report = await analyzePayment(
      {
        supplier: {},
        email: { from: "x@gmail.com", subject: "", body: "" },
        iban: "FR76 3000 4008 1700 0102 9384 778",
      },
      fixtureDependencies(),
    );
    expect(report.domain).toBeNull();
    expect(ids(report)).toEqual(expect.arrayContaining(["BCL-IBAN-001", "BCL-SND-003"]));
  });

  it("signale un domaine inexistant et un email usurpé", async () => {
    const report = await analyzePayment(
      {
        supplier: { domain: "lumen-impression.fr" },
        email: {
          from: "compta@fournisseur-inconnu-xyz.fr",
          returnPath: "bounce@relay.example",
          subject: "Facture",
          body: "Merci.",
          authenticationResults: "mx; spf=fail; dkim=none; dmarc=fail",
        },
      },
      fixtureDependencies(),
    );
    expect(ids(report)).toEqual(
      expect.arrayContaining(["BCL-DOM-001", "BCL-SND-002", "BCL-SND-005", "BCL-SND-006"]),
    );
  });
});
