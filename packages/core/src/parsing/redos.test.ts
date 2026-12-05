import { describe, expect, it } from "vitest";
import { fixtureDependencies } from "../demo/scenarios.ts";
import { analyzePayment } from "../engine/pipeline.ts";
import { displayedAddresses, parseEmailAddress } from "./domain-name.ts";
import { findIbans } from "./iban.ts";
import { parseRawEmail } from "./raw-email.ts";

/**
 * Résistance aux entrées piégées (ReDoS). Tailles maximales acceptées par l'API : 200 000
 * caractères pour l'email original, 30 000 pour le texte. Avant correction, quatre de ces cas
 * bloquaient l'analyse de 6 s à plus d'une minute ; une lecture linéaire les traite en 1 à 20 ms.
 * Le budget est large pour ne pas dépendre de la machine, mais très loin du quadratique.
 */
const RAW = 200_000;
const BODY = 30_000;
const BUDGET_MS = 500;

const fill = (unit: string, size: number) => unit.repeat(Math.ceil(size / unit.length)).slice(0, size);
const raw = (headers: string, body = "x") => `${headers}\n\n${body}`.slice(0, RAW);

function timed(run: () => unknown): number {
  const started = performance.now();
  run();
  return performance.now() - started;
}

const RAW_EMAILS: Record<string, string> = {
  "HTML fait de « < » jamais refermés": raw("From: a@b.fr\nContent-Type: text/html", fill("<", RAW)),
  "en-têtes répétés": raw(fill("X: a\n", RAW - 10).trimEnd()),
  "expéditeur en guillemets échappés": raw(`From: "${fill('\\"', RAW - 20)}`),
  "nom affiché sans @": raw(`From: ${fill("a", RAW - 30)} <x@lumen.fr>`),
  "encoded-words jamais refermés": raw(`Subject: ${fill("=?a", RAW - 20)}`),
  "Authentication-Results sans fin": raw(`Authentication-Results: ${fill("spf= ", RAW - 40)}`),
};

describe("ReDoS : email original piégé de 200 000 caractères", () => {
  for (const [label, email] of Object.entries(RAW_EMAILS)) {
    it(`${label} : lecture et analyse complète en temps linéaire`, async () => {
      let parsed = parseRawEmail("");
      expect(timed(() => (parsed = parseRawEmail(email)))).toBeLessThan(BUDGET_MS);
      expect(timed(() => parseEmailAddress(parsed.from))).toBeLessThan(BUDGET_MS);
      expect(timed(() => displayedAddresses(parsed.from))).toBeLessThan(BUDGET_MS);
      const started = performance.now();
      await analyzePayment({ supplier: {}, email: parsed }, fixtureDependencies());
      expect(performance.now() - started).toBeLessThan(BUDGET_MS * 2);
    });
  }
});

describe("ReDoS : texte de 30 000 caractères", () => {
  for (const [label, body] of Object.entries({
    "groupes de cinq chiffres (RIB)": fill("12345 ", BODY),
    "faux IBAN sans fin": fill("FR76 1234 ", BODY),
    "lettres et chiffres mêlés": fill("A1B2C3D4E5F ", BODY),
    "mots surveillés répétés": fill("urgent changement de nouveau ", BODY),
  })) {
    it(`${label} : IBAN et règles du message en temps linéaire`, async () => {
      expect(timed(() => findIbans(body))).toBeLessThan(BUDGET_MS);
      const started = performance.now();
      await analyzePayment({ supplier: {}, email: { from: "", subject: "", body } }, fixtureDependencies());
      expect(performance.now() - started).toBeLessThan(BUDGET_MS * 2);
    });
  }
});

describe("lecture linéaire, mêmes résultats", () => {
  it("l'adresse réelle reste la dernière entre chevrons, hors guillemets", () => {
    const real = (header: string) => parseEmailAddress(header)?.domain;
    expect(real('"Lumen <factures@lumen-impression.fr>" <x@autre.com>')).toBe("autre.com");
    expect(real('"Lu\\"men <factures@lumen-impression.fr>" <x@autre.com>')).toBe("autre.com");
    expect(real('"Lumen <x@autre.com>')).toBe("autre.com");
  });

  it("une adresse écrite dans le nom affiché est toujours repérée", () => {
    const shown = (header: string) => displayedAddresses(header).map((a) => a.domain);
    expect(shown("Service factures@lumen-impression.fr <x@autre.com>")).toEqual(["lumen-impression.fr"]);
    expect(shown("compta,factures@lumen-impression.fr <x@autre.com>")).toEqual(["lumen-impression.fr"]);
  });

  it("garde l'ordre des en-têtes répétés", () => {
    const email = parseRawEmail(
      "From: a@b.fr\nAuthentication-Results: mx; spf=fail\nAuthentication-Results: mx; dmarc=fail\n\nx",
    );
    expect(email.authenticationResults).toBe("mx; spf=fail; mx; dmarc=fail");
  });

  it("un « < » isolé dans le HTML ne cache plus le texte qui le suit", () => {
    const email = parseRawEmail(
      "From: a@b.fr\nContent-Type: text/html\n\n<p>Montant < 5 000 €</p><b>Nouveau RIB : LT66 3999 0482 7193 6450</b>",
    );
    expect(email.body).toContain("Montant < 5 000 €");
    expect(email.body).toContain("Nouveau RIB : LT66 3999 0482 7193 6450");
  });
});
