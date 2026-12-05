import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, deltaE, hexFromLinear, linearRgb, simulate } from "./color-math.ts";
import {
  BRAND_CONSTANTS,
  COLOR_TOKENS,
  CONTRAST_PAIRS,
  THEMES,
  type ThemeName,
  colorValue,
} from "./tokens.ts";

const stylesheet = readFileSync(new URL("../styles/globals.css", import.meta.url), "utf8").replace(
  /\r\n/g,
  "\n",
);

/** Déclarations `--nom: valeur;` du premier bloc dont le sélecteur commence par `selector`. */
function block(selector: string): Map<string, string> {
  const start = stylesheet.indexOf(`${selector}`);
  if (start < 0) throw new Error(`Bloc introuvable : ${selector}`);
  const open = stylesheet.indexOf("{", start);
  const close = stylesheet.indexOf("}", open);
  const body = stylesheet.slice(open + 1, close);
  return new Map(
    [...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(
      ([, name, value]) => [name ?? "", (value ?? "").trim().toLowerCase()] as const,
    ),
  );
}

const declared: Record<ThemeName | "constants", Map<string, string>> = {
  constants: block("\n:root {"),
  light: block('\n:root,\n[data-theme="light"] {'),
  dark: block('\n[data-theme="dark"] {'),
};

/** Mélange sRGB à mi-chemin : la couleur sous un libellé centré dans un dégradé à deux arrêts. */
function midpoint(a: string, b: string): string {
  const channel = (hex: string, offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16);
  const mix = (offset: number) =>
    Math.round((channel(a, offset) + channel(b, offset)) / 2)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}

/** Teinte OKLCh en degrés, pour repérer un violet résiduel. */
function hueDegrees(hex: string): { hue: number; chroma: number } {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { hue: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360, chroma: Math.hypot(A, B) };
}

describe("mathématiques de couleur", () => {
  it("mesure le contraste comme WCAG 2", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#ffffff", "#0e1726")).toBe(contrastRatio("#0e1726", "#ffffff"));
  });

  it("fait l'aller-retour hexadécimal sans perte", () => {
    for (const hex of ["#000000", "#ffffff", "#d9332b", "#0b8f82"]) {
      expect(hexFromLinear(linearRgb(hex))).toBe(hex);
    }
  });

  it("refuse une couleur mal formée", () => {
    expect(() => linearRgb("rouge")).toThrow("Couleur invalide");
    expect(() => linearRgb("#fff")).toThrow("Couleur invalide");
  });

  it("confond un rouge et un vert de même clarté pour une personne deutéranope", () => {
    const red = "#c0392b";
    const green = "#6f8f1f";
    expect(deltaE(red, green)).toBeGreaterThan(20);
    expect(deltaE(red, green, "deutan")).toBeLessThan(deltaE(red, green) / 2);
    expect(simulate("#ffffff", "protan")).toBe("#ffffff");
  });
});

describe("jetons de couleur", () => {
  it("déclare dans la feuille de style exactement les valeurs du miroir typé", () => {
    for (const token of COLOR_TOKENS) {
      for (const theme of THEMES) {
        expect(declared[theme].get(token.name), `${token.name} (${theme})`).toBe(token[theme]);
      }
    }
    for (const constant of BRAND_CONSTANTS) {
      expect(declared.constants.get(constant.name), constant.name).toBe(constant.value);
    }
  });

  it("ne déclare aucune couleur de thème absente du miroir typé", () => {
    const known = new Set(COLOR_TOKENS.map((token) => token.name));
    for (const theme of THEMES) {
      const colours = [...declared[theme]].filter(([, value]) => /^#[0-9a-f]{6}$/.test(value));
      for (const [name] of colours) expect(known.has(name), `${name} (${theme})`).toBe(true);
    }
  });

  it("garde le bleu de marque #0866FF dans les deux thèmes", () => {
    expect(colorValue("brand-primary", "light")).toBe("#0866ff");
    expect(colorValue("brand-primary", "dark")).toBe("#0866ff");
    for (const theme of THEMES) expect(declared[theme].has("brand-primary")).toBe(false);
  });

  it("n'emploie aucun violet", () => {
    const all = [
      ...COLOR_TOKENS.flatMap((token) => [token.light, token.dark]),
      ...BRAND_CONSTANTS.map((token) => token.value),
    ];
    for (const hex of all) {
      const { hue, chroma } = hueDegrees(hex);
      const violet = chroma > 0.04 && hue > 275 && hue < 330;
      expect(violet, `${hex} teinte ${hue.toFixed(0)}°`).toBe(false);
    }
  });
});

describe("contrastes WCAG 2.2 AA", () => {
  for (const theme of THEMES) {
    for (const pair of CONTRAST_PAIRS) {
      it(`${pair.usage} (${theme})`, () => {
        const fg = colorValue(pair.fg, theme);
        for (const bg of pair.bg) {
          const ratio = contrastRatio(fg, colorValue(bg, theme));
          expect(ratio, `${pair.fg} ${fg} sur ${bg} ${colorValue(bg, theme)}`).toBeGreaterThanOrEqual(
            pair.min,
          );
        }
      });
    }

    it(`texte centré du bouton principal (${theme})`, () => {
      const middle = midpoint(colorValue("button-from", theme), colorValue("button-to", theme));
      expect(contrastRatio(colorValue("text-on-brand", theme), middle)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
