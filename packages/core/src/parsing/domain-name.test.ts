import { describe, expect, it } from "vitest";
import {
  brandOf,
  displayedAddresses,
  isFreeMailProvider,
  parseEmailAddress,
  toDomain,
} from "./domain-name.ts";

describe("parseEmailAddress", () => {
  it("lit la forme « Nom <adresse> »", () => {
    expect(parseEmailAddress("Compta Lumen <Compta@Lumen-Impression.fr>")).toEqual({
      address: "compta@lumen-impression.fr",
      domain: "lumen-impression.fr",
    });
  });
  it("lit l'adresse réelle, pas celle glissée dans le nom affiché (RT-05)", () => {
    const header = '"Lumen <factures@lumen-impression.fr>" <factures@lumen-reglements.com>';
    expect(parseEmailAddress(header)?.domain).toBe("lumen-reglements.com");
    expect(parseEmailAddress("Lumen <factures@lumen-impression.fr> <x@autre.fr>")?.domain).toBe("autre.fr");
  });
  it("relève les adresses écrites dans le nom affiché", () => {
    const header = '"Lumen <factures@lumen-impression.fr>" <factures@lumen-reglements.com>';
    expect(displayedAddresses(header).map((a) => a.address)).toEqual(["factures@lumen-impression.fr"]);
    expect(displayedAddresses("Compta Lumen <compta@lumen-impression.fr>")).toEqual([]);
    expect(displayedAddresses("compta@lumen-impression.fr")).toEqual([]);
    expect(displayedAddresses(undefined)).toEqual([]);
  });
  it("lit un domaine international : forme ASCII pour le DNS, forme affichée gardée (RT-06)", () => {
    const shown = `lumen-impressi${String.fromCodePoint(0x043e)}n.fr`;
    const parsed = parseEmailAddress(`Compta <compta@${shown}>`);
    expect(parsed?.domain).toMatch(/^xn--lumen-impressi.*\.fr$/);
    expect(parsed?.unicodeDomain).toBe(shown);
    expect(toDomain(shown)).toBe(parsed?.domain);
  });
  it("lit une adresse seule", () => {
    expect(parseEmailAddress("a.b@exemple.com")?.domain).toBe("exemple.com");
  });
  it("renvoie null pour une valeur absente ou illisible", () => {
    expect(parseEmailAddress(undefined)).toBeNull();
    expect(parseEmailAddress("pas une adresse")).toBeNull();
  });
});

describe("toDomain", () => {
  it.each([
    ["https://www.Exemple.fr/contact?x=1", "exemple.fr"],
    ["contact@exemple.fr", "exemple.fr"],
    ["exemple.fr:443", "exemple.fr"],
  ])("normalise %s", (input, expected) => {
    expect(toDomain(input)).toBe(expected);
  });
  it("refuse ce qui n'est pas un domaine", () => {
    expect(toDomain("localhost")).toBeNull();
    expect(toDomain("-bad-.fr")).toBeNull();
  });
});

describe("brandOf et messageries gratuites", () => {
  it("extrait la marque, y compris sous un suffixe de second niveau", () => {
    expect(brandOf("lumen-impression.fr")).toBe("lumen-impression");
    expect(brandOf("acme.co.uk")).toBe("acme");
    expect(brandOf("localhost")).toBe("localhost");
  });
  it("reconnaît une messagerie gratuite", () => {
    expect(isFreeMailProvider("gmail.com")).toBe(true);
    expect(isFreeMailProvider("lumen-impression.fr")).toBe(false);
  });
});
