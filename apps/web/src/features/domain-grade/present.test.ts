import type { DnsFacts } from "@bouclier/core";
import { gradeDomain } from "@bouclier/core";
import { describe, expect, it } from "vitest";
import {
  checkCards,
  fixesHeading,
  fixesMessage,
  readProblem,
  readTime,
  type GradeResult,
} from "./present.ts";

const grade = (domain: string, facts: DnsFacts): GradeResult => ({ ...gradeDomain(domain, facts), facts });

const BARE: DnsFacts = { exists: true, mx: false, spf: { present: false }, dmarc: { present: false } };
const STRONG: DnsFacts = {
  exists: true,
  mx: true,
  spf: { present: true, record: "v=spf1 -all", policy: "strict" },
  dmarc: { present: true, record: "v=DMARC1; p=reject", policy: "reject" },
};

describe("checkCards", () => {
  it("marque à corriger un domaine sans SPF ni DMARC, et MX en information", () => {
    const cards = checkCards(grade("test.com", BARE));
    expect(cards.map((c) => [c.key, c.tone, c.status, c.record])).toEqual([
      ["spf", "ko", "Absent", null],
      ["dmarc", "ko", "Absent", null],
      ["mx", "info", "Absent", null],
    ]);
  });

  it("reprend les constats et les enregistrements lus d'un domaine protégé", () => {
    const [spf, dmarc, mx] = checkCards(grade("impots.gouv.fr", STRONG));
    expect(spf).toMatchObject({ tone: "ok", status: "Strict", title: "SPF strict", record: "v=spf1 -all" });
    expect(dmarc).toMatchObject({ tone: "ok", status: "Rejet", title: "DMARC en rejet" });
    expect(mx).toMatchObject({ tone: "info", status: "Présent", record: "MX déclaré" });
  });

  it("nomme chaque politique comme l'écran", () => {
    const facts: DnsFacts = {
      ...STRONG,
      spf: { present: true, record: "v=spf1 ?all", policy: "neutral" },
      dmarc: { present: true, record: "v=DMARC1; p=none", policy: "none" },
    };
    const [spf, dmarc] = checkCards(grade("lille.fr", facts));
    expect([spf?.tone, spf?.status, dmarc?.tone, dmarc?.status]).toEqual([
      "ko",
      "Permissif",
      "ko",
      "Observation",
    ]);
  });
});

describe("correctifs", () => {
  it("accorde le titre au nombre de correctifs", () => {
    expect(fixesHeading(0)).toBe("Aucun correctif nécessaire");
    expect(fixesHeading(1)).toBe("1 correctif à transmettre à votre prestataire");
    expect(fixesHeading(2)).toBe("2 correctifs à transmettre à votre prestataire");
  });

  it("écrit un message complet pour le prestataire", () => {
    const message = fixesMessage(grade("test.com", BARE));
    expect(message.split("\n")[0]).toBe("Correctifs DNS pour test.com, relevés par Bouclier");
    expect(message).toContain("Hôte : _dmarc.test.com");
    expect(message).toContain("Valeur : v=DMARC1; p=quarantine; rua=mailto:dmarc@test.com");
    expect(message.match(/^\d\. /gm)).toHaveLength(2);
    expect(message.endsWith("\n")).toBe(false);
  });
});

describe("readProblem", () => {
  it("garde le titre d'une saisie invalide", () => {
    expect(
      readProblem(422, { title: "Domaine invalide", detail: "Exemple attendu : monentreprise.fr" }),
    ).toEqual({
      kind: "invalid",
      message: "Domaine invalide. Exemple attendu : monentreprise.fr",
    });
  });

  it("distingue un domaine inexistant d'une panne", () => {
    expect(
      readProblem(404, { title: "Domaine inexistant", detail: "x.fr n'est enregistré nulle part." }).kind,
    ).toBe("missing");
    expect(readProblem(502, { title: "DNS injoignable" })).toMatchObject({
      kind: "failure",
      title: "DNS injoignable",
    });
    expect(readProblem(500, null)).toMatchObject({ kind: "failure", title: "Analyse impossible" });
  });
});

it("écrit l'heure de lecture à la française", () => {
  expect(readTime(new Date(2026, 11, 5, 21, 7))).toBe("21 h 07");
  expect(readTime(new Date(2026, 11, 5, 9, 30))).toBe("9 h 30");
});
