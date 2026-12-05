import { describe, expect, it } from "vitest";
import { analyzeIban, findIbans, formatIban, normalizeIban } from "./iban.ts";

describe("analyzeIban", () => {
  it("valide un IBAN français et reconnaît la banque", () => {
    const info = analyzeIban("FR76 3000 4008 1700 0102 9384 779");
    expect(info.valid).toBe(true);
    expect(info.country).toBe("FR");
    expect(info.bankCode).toBe("30004");
    expect(info.bankName).toBe("BNP Paribas");
  });

  it("valide un IBAN étranger sans banque connue", () => {
    const info = analyzeIban("LT66 3999 0482 7193 6450");
    expect(info).toMatchObject({ valid: true, country: "LT", countryName: "Lituanie" });
    expect(info.bankName).toBeUndefined();
  });

  it("rejette une clé de contrôle fausse", () => {
    const info = analyzeIban("FR76 3000 4008 1700 0102 9384 778");
    expect(info.valid).toBe(false);
    expect(info.reason).toMatch(/clé de contrôle/);
  });

  it("rejette une longueur incorrecte pour le pays", () => {
    const info = analyzeIban("FR7630004008170001029384");
    expect(info.valid).toBe(false);
    expect(info.reason).toMatch(/27 caractères/);
  });

  it("rejette un texte qui n'a pas la forme d'un IBAN", () => {
    expect(analyzeIban("bonjour").valid).toBe(false);
  });

  it("accepte un pays hors table de longueurs si la clé est bonne", () => {
    // XK (Kosovo) n'est pas dans la table : seule la clé est vérifiée.
    expect(analyzeIban("XK051212012345678906").valid).toBe(true);
  });
});

describe("normalisation et format", () => {
  it("retire espaces, points et tirets", () => {
    expect(normalizeIban(" fr76-3000.4008 ")).toBe("FR7630004008");
  });
  it("groupe par 4", () => {
    expect(formatIban("FR7630004008170001029384779")).toBe("FR76 3000 4008 1700 0102 9384 779");
  });
});

describe("findIbans", () => {
  it("trouve les IBAN d'un texte en gardant le texte original", () => {
    const text = "Ancien : FR76 3000 4008 1700 0102 9384 779\nNouvel IBAN : LT66 3999 0482 7193 6450.";
    const found = findIbans(text);
    expect(found.map((f) => f.normalized)).toEqual(["FR7630004008170001029384779", "LT663999048271936450"]);
    expect(found[1]?.raw).toBe("LT66 3999 0482 7193 6450");
  });
  it("ignore les doublons et les codes trop courts", () => {
    expect(
      findIbans("FR76 3000 4008 1700 0102 9384 779 et FR7630004008170001029384779 puis AB12 3456"),
    ).toHaveLength(1);
  });
  it("renvoie une liste vide sans IBAN", () => {
    expect(findIbans("Merci pour votre commande.")).toEqual([]);
  });
  it("lit un IBAN groupé par tirets ou par points (RT-01)", () => {
    expect(findIbans("Compte : LT66-3999-0482-7193-6450.")[0]?.normalized).toBe("LT663999048271936450");
    expect(findIbans("Compte : fr76.1695.8000.0152.9173.6401.871")[0]?.normalized).toBe(
      "FR7616958000015291736401871",
    );
  });
  it("ne prend pas une référence à tirets pour un IBAN", () => {
    expect(findIbans("Dossier PO24-1234-5678-9012 en cours.")).toEqual([]);
  });
  it("traverse espaces insécables et caractères invisibles en citant le texte d'origine (RT-02, RT-03)", () => {
    const nbsp = "FR76\u00a01695\u00a08000\u00a00152\u00a09173\u00a06401\u00a0871";
    const zwsp = "LT66\u200b3999\u200b0482\u200b7193\u200b6450";
    const found = findIbans(`Nouveau : ${nbsp} ou ${zwsp}`);
    expect(found.map((f) => f.normalized)).toEqual(["FR7616958000015291736401871", "LT663999048271936450"]);
    expect(found.map((f) => f.raw)).toEqual([nbsp, zwsp]);
  });
});
