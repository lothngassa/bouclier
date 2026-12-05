import { describe, expect, it } from "vitest";
import { analyzeIban, findIbans, formatIban, ibanFromBban, isValidRibKey, normalizeIban } from "./iban.ts";

describe("RIB français", () => {
  it("vérifie la clé RIB, lettres du compte comprises", () => {
    expect(isValidRibKey("30004", "00817", "00010293847", "79")).toBe(true);
    expect(isValidRibKey("30004", "00817", "00010293847", "78")).toBe(false);
    // A et J valent tous deux 1 : 0000000A123 et 0000000J123 ont la même clé.
    const keys = ["0000000A123", "0000000J123"].map((account) =>
      Array.from({ length: 98 }, (_, k) => String(k).padStart(2, "0")).find((k) =>
        isValidRibKey("12345", "67890", account, k),
      ),
    );
    expect(keys[0]).toBe(keys[1]);
  });

  it("construit l'IBAN correspondant", () => {
    expect(ibanFromBban("FR", "30004008170001029384779")).toBe("FR7630004008170001029384779");
  });

  it("lit un RIB écrit en clair, avec ou sans libellés (RT-04)", () => {
    const labelled = "Code banque : 16958 / Code guichet : 00001 / N° de compte : 52917364018 / Clé RIB : 71";
    const found = findIbans(`Voici nos références :\n${labelled}\nMerci.`);
    expect(found).toEqual([
      { raw: labelled.slice(labelled.indexOf("16958")), normalized: "FR7616958000015291736401871" },
    ]);
    expect(findIbans("RIB 16958 00001 52917364018 71")[0]?.normalized).toBe("FR7616958000015291736401871");
  });

  it("ignore une suite de chiffres dont la clé RIB est fausse", () => {
    expect(findIbans("Commande 59000 du 12345, lot 52917364018, page 72")).toEqual([]);
  });
});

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
