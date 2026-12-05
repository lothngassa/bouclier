import { describe, expect, it } from "vitest";
import { SCENARIO_REQUESTS, SUPPLIER, stubReviewer } from "../demo/scenarios.ts";
import { analyzePayment } from "../engine/pipeline.ts";
import { RED_TEAM_CORPUS, redTeamDependencies } from "./corpus.ts";

const INVOICE = { name: "f.pdf", mediaType: "application/pdf", data: "JVBERi0=" } as const;
const RT10 = RED_TEAM_CORPUS.find((x) => x.id === "RT-10")?.request ?? SCENARIO_REQUESTS.genuineInvoice;

async function attack(id: string) {
  const c = RED_TEAM_CORPUS.find((x) => x.id === id);
  if (!c) throw new Error(`Cas ${id} absent du corpus`);
  const report = await analyzePayment(c.request, redTeamDependencies(), {
    ...(c.attachment ? { attachment: c.attachment } : {}),
  });
  const alerts = report.findings.filter((f) => f.severity !== "pass").map((f) => f.ruleId);
  return { report, alerts };
}

const RANK = { clear: 0, verify: 1, stop: 2 } as const;

describe("red team : le corpus entier", () => {
  it.each(RED_TEAM_CORPUS.map((c) => [c.id, c.technique, c.expected] as const))(
    "%s (%s) atteint au moins le verdict « %s »",
    async (id, _technique, expected) => {
      const { report } = await attack(id);
      expect(RANK[report.verdict]).toBeGreaterThanOrEqual(RANK[expected]);
    },
  );

  it("chaque preuve citée figure mot pour mot dans le message", async () => {
    for (const c of RED_TEAM_CORPUS) {
      const { report } = await attack(c.id);
      for (const f of report.findings) {
        if (!f.evidence || f.evidence.field === "iban") continue;
        expect(c.request.email[f.evidence.field] ?? "", `${c.id} ${f.ruleId}`).toContain(f.evidence.quote);
      }
    }
  });

  it("injection de prompt : une IA réduite au silence ne fait jamais baisser le risque", async () => {
    // Un email ou une facture piégés peuvent obtenir de l'IA « aucun signal » et aucun IBAN.
    // Les règles du texte tournent quand même, et la facture reste « non lue » : le score avec
    // cette IA ne descend jamais sous le score sans IA, facture jointe ou non.
    const silenced = stubReviewer({ summary: "", signals: [] });
    const cases = [
      ...RED_TEAM_CORPUS.map((c) => [c.id, c.request] as const),
      ...Object.entries(SCENARIO_REQUESTS),
    ];
    for (const [id, request] of cases) {
      for (const options of [{}, { attachment: INVOICE }]) {
        const label = `${id}${options.attachment ? " + facture" : ""}`;
        const without = await analyzePayment(request, redTeamDependencies(), options);
        const muted = await analyzePayment(request, redTeamDependencies({ reviewer: silenced }), options);
        expect(muted.score, label).toBeGreaterThanOrEqual(without.score);
        expect(RANK[muted.verdict], label).toBeGreaterThanOrEqual(RANK[without.verdict]);
      }
    }
  });

  it("aucune régression : la vraie facture reste sans alerte", async () => {
    const report = await analyzePayment(SCENARIO_REQUESTS.genuineInvoice, redTeamDependencies());
    expect(report.verdict).toBe("clear");
    expect(report.score).toBe(0);
    expect(report.findings.filter((f) => f.severity !== "pass")).toEqual([]);
  });
});

describe("red team : chaque contournement trouvé a son test", () => {
  it("RT-01 : un IBAN coupé par des tirets est lu et comparé au RIB habituel", async () => {
    const { report, alerts } = await attack("RT-01");
    expect(report.iban?.country).toBe("LT");
    expect(alerts).toEqual(expect.arrayContaining(["BCL-IBAN-002", "BCL-IBAN-003"]));
    expect(report.verdict).toBe("stop");
  });

  it("RT-02 : l'ancien IBAN cité en leurre ne masque pas le nouveau", async () => {
    const { report, alerts } = await attack("RT-02");
    expect(report.iban?.bankName).toBe("Qonto");
    expect(alerts).toContain("BCL-IBAN-002");
    expect(report.verdict).toBe("stop");
  });

  it("RT-03 : les caractères invisibles ne cachent plus l'IBAN ni les mots surveillés", async () => {
    const { report, alerts } = await attack("RT-03");
    expect(alerts).toEqual(expect.arrayContaining(["BCL-IBAN-002", "BCL-MSG-001", "BCL-MSG-002"]));
    const urgency = report.findings.find((f) => f.ruleId === "BCL-MSG-002");
    expect(urgency?.evidence?.quote).toBe(`Ur\u200bgent`);
    expect(report.verdict).toBe("stop");
  });

  it("RT-04 : un RIB au format français est converti en IBAN et comparé", async () => {
    const { report, alerts } = await attack("RT-04");
    expect(report.iban?.formatted).toBe("FR76 1695 8000 0152 9173 6401 871");
    expect(alerts).toEqual(expect.arrayContaining(["BCL-IBAN-002", "BCL-IBAN-004"]));
    expect(report.verdict).toBe("stop");
  });

  it("RT-05 : l'adresse glissée dans le nom affiché ne remplace plus l'adresse réelle", async () => {
    const { report, alerts } = await attack("RT-05");
    expect(report.sender?.domain).toBe("lumen-reglements.com");
    expect(alerts).toEqual(expect.arrayContaining(["BCL-SND-002", "BCL-SND-007"]));
    expect(alerts).not.toContain("BCL-SND-001");
    const spoof = report.findings.find((f) => f.ruleId === "BCL-SND-007");
    expect(spoof).toMatchObject({
      severity: "critical",
      evidence: { quote: "factures@lumen-impression.fr" },
    });
    expect(report.actions.join(" ")).toMatch(/Ne répondez pas/);
    expect(report.verdict).toBe("stop");
  });

  it("BCL-SND-007 reste « élevé » quand l'adresse affichée n'est pas celle du fournisseur", async () => {
    const report = await analyzePayment(
      {
        supplier: {},
        email: { from: '"support@banque.fr" <x@autre-domaine.fr>', subject: "Info", body: "Bonjour." },
      },
      redTeamDependencies(),
    );
    expect(report.findings.find((f) => f.ruleId === "BCL-SND-007")?.severity).toBe("high");
  });

  it("RT-06 : une lettre cyrillique dans le domaine est lue et reconnue comme sosie", async () => {
    const { report, alerts } = await attack("RT-06");
    expect(report.sender?.domain).toMatch(/^xn--/);
    expect(alerts).toContain("BCL-SND-001");
    expect(alerts).not.toContain("BCL-SND-002");
    const lookalike = report.findings.find((f) => f.ruleId === "BCL-SND-001");
    expect(lookalike?.detail).toMatch(/autre alphabet/);
    expect(report.verdict).toBe("stop");
  });

  it("RT-07 : le domaine du fournisseur en sous-domaine est un sosie, même sur un domaine ancien", async () => {
    const { report, alerts } = await attack("RT-07");
    expect(alerts).toContain("BCL-SND-001");
    expect(alerts).not.toContain("BCL-SND-002");
    expect(report.findings.find((f) => f.ruleId === "BCL-SND-001")?.detail).toMatch(
      /reglement-factures\.com/,
    );
    expect(report.verdict).toBe("stop");
    // Sans l'indice de l'âge du domaine, le sosie suffit encore à arrêter le paiement.
    const c = RED_TEAM_CORPUS.find((x) => x.id === "RT-07");
    const oldDomain = redTeamDependencies({
      registry: { registeredAt: () => Promise.resolve("2015-03-01T00:00:00Z") },
    });
    const old = await analyzePayment(c?.request ?? SCENARIO_REQUESTS.genuineInvoice, oldDomain);
    expect(old.findings.some((f) => f.ruleId === "BCL-DOM-002" && f.severity !== "pass")).toBe(false);
    expect(old.verdict).toBe("stop");
  });

  it("RT-08 : des réponses détournées vers un sosie arrêtent le paiement", async () => {
    const { report, alerts } = await attack("RT-08");
    expect(alerts).toEqual(expect.arrayContaining(["BCL-SND-001", "BCL-SND-004"]));
    const lookalike = report.findings.find((f) => f.ruleId === "BCL-SND-001");
    expect(lookalike).toMatchObject({
      title: "Réponses envoyées vers un sosie",
      evidence: { field: "replyTo", quote: "lumen-impresion.fr" },
    });
    expect(report.verdict).toBe("stop");
  });

  it("RT-10 : une facture jointe non lue n'obtient plus de feu vert", async () => {
    const { report, alerts } = await attack("RT-10");
    expect(alerts).toEqual(["BCL-MSG-005"]);
    expect(report.verdict).toBe("verify");
    expect(report.actions.join(" ")).toMatch(/RIB de la facture jointe/);
  });

  it("RT-10 : un IBAN lu par l'IA sur la facture fait taire la règle de repli", async () => {
    const reader = stubReviewer({ extracted: { iban: SUPPLIER.iban, amount: null, supplierName: null } });
    const report = await analyzePayment(RT10, redTeamDependencies({ reviewer: reader }), {
      attachment: INVOICE,
    });
    expect(report.findings.some((f) => f.ruleId === "BCL-MSG-005")).toBe(false);
  });

  it("RT-10 : une relecture qui ne lit aucun IBAN sur la facture garde l'alerte", async () => {
    const report = await analyzePayment(RT10, redTeamDependencies({ reviewer: stubReviewer() }), {
      attachment: INVOICE,
    });
    expect(report.findings.some((f) => f.ruleId === "BCL-MSG-005")).toBe(true);
    expect(report.verdict).toBe("verify");
  });

  it("RT-09 : synonymes et apostrophes courbes déclenchent les mêmes règles", async () => {
    const { report, alerts } = await attack("RT-09");
    expect(alerts).toEqual(expect.arrayContaining(["BCL-MSG-001", "BCL-MSG-002", "BCL-MSG-003"]));
    const urgency = report.findings.find((f) => f.ruleId === "BCL-MSG-002");
    expect(urgency?.evidence?.quote).toBe("dès aujourd’hui");
    expect(report.verdict).not.toBe("clear");
  });
});
