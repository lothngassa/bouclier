import { describe, expect, it } from "vitest";
import { brandOf, isFreeMailProvider, parseEmailAddress, toDomain } from "./domain-name.ts";

describe("parseEmailAddress", () => {
  it("lit la forme « Nom <adresse> »", () => {
    expect(parseEmailAddress("Compta Lumen <Compta@Lumen-Impression.fr>")).toEqual({
      address: "compta@lumen-impression.fr",
      domain: "lumen-impression.fr",
    });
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
