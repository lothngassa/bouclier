import { describe, expect, it } from "vitest";
import { compareDomains, editDistance, visualSkeleton } from "./lookalike.ts";

const ref = "lumen-impression.fr";

describe("compareDomains", () => {
  it("reconnaît le même domaine et ses sous-domaines", () => {
    expect(compareDomains(ref, ref).kind).toBe("same");
    expect(compareDomains(`mail.${ref}`, ref).kind).toBe("same");
  });

  it.each([
    ["lumen-impression.com", "tld-swap"],
    ["lumen-impresslon.fr", "homoglyph"],
    ["lumen-imprssion.fr", "typo"],
    ["lumen-impression-factures.fr", "affix"],
    ["lumen-impression.fr.reglement-factures.com", "subdomain"],
    ["factures.lumen-impresslon.paiement.com", "subdomain"],
  ])("détecte le sosie %s (%s)", (candidate, technique) => {
    const result = compareDomains(candidate, ref);
    expect(result.kind).toBe("lookalike");
    expect(result.kind === "lookalike" && result.technique).toBe(technique);
  });

  it("détecte une lettre cyrillique qui imite une lettre latine (mixed-script)", () => {
    const cyrillicO = String.fromCodePoint(0x043e);
    const result = compareDomains(`lumen-impressi${cyrillicO}n.fr`, ref);
    expect(result.kind === "lookalike" && result.technique).toBe("mixed-script");
  });

  it("ne confond pas deux entreprises différentes", () => {
    expect(compareDomains("boulangerie-martin.fr", ref).kind).toBe("unrelated");
  });

  it("ignore les petites marques pour éviter les faux positifs", () => {
    expect(compareDomains("abd.fr", "abc.fr").kind).toBe("unrelated");
  });
});

describe("primitives", () => {
  it("calcule la distance d'édition avec inversion", () => {
    expect(editDistance("lumen", "lumen")).toBe(0);
    expect(editDistance("lumen", "lmuen")).toBe(1);
    expect(editDistance("lumen", "lumens")).toBe(1);
    expect(editDistance("", "abc")).toBe(3);
  });
  it("réduit les caractères confondables", () => {
    expect(visualSkeleton("rnicrosoft")).toBe(visualSkeleton("microsoft"));
    expect(visualSkeleton("g00gle")).toBe(visualSkeleton("google"));
  });
});
