/**
 * Mathématiques de couleur du design system.
 *
 * Tout ce qui se calcule est calculé, jamais jugé à l'œil : contraste WCAG 2, simulation du
 * daltonisme (Machado, Oliveira et Fernandes 2009, sévérité 1.0) et distance perceptive
 * (distance euclidienne dans OKLab, multipliée par 100). Les seuils du test des jetons sont
 * calibrés sur ce modèle de simulation : le changer oblige à les recalibrer.
 */

export type Rgb = readonly [number, number, number];
export type Deficiency = "protan" | "deutan" | "tritan";

export const DEFICIENCIES: readonly Deficiency[] = ["protan", "deutan", "tritan"];

type Matrix = readonly [Rgb, Rgb, Rgb];

const MACHADO: Record<Deficiency, Matrix> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

const HEX = /^#[0-9a-f]{6}$/i;

const toLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const toGamma = (channel: number): number =>
  channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055;

const clamp = (value: number): number => Math.max(0, Math.min(1, value));

/** Couleur hexadécimale (#rrggbb) vers RGB linéaire. Refuse toute autre forme. */
export function linearRgb(hex: string): Rgb {
  if (!HEX.test(hex)) throw new Error(`Couleur invalide : ${hex}`);
  const channel = (offset: number) => toLinear(Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
  return [channel(1), channel(3), channel(5)];
}

/** RGB linéaire vers couleur hexadécimale. */
export function hexFromLinear([r, g, b]: Rgb): string {
  const part = (channel: number) =>
    Math.round(toGamma(clamp(channel)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** Luminance relative WCAG 2. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste WCAG 2, de 1 (identiques) à 21 (noir sur blanc). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** La couleur telle que la perçoit une personne atteinte de la déficience donnée. */
export function simulate(hex: string, deficiency: Deficiency): string {
  return hexFromLinear(simulateLinear(linearRgb(hex), deficiency));
}

function simulateLinear([r, g, b]: Rgb, deficiency: Deficiency): Rgb {
  const [x, y, z] = MACHADO[deficiency];
  return [
    clamp(x[0] * r + x[1] * g + x[2] * b),
    clamp(y[0] * r + y[1] * g + y[2] * b),
    clamp(z[0] * r + z[1] * g + z[2] * b),
  ];
}

function oklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * Écart perçu entre deux couleurs (OKLab x 100). Avec une déficience, l'écart est mesuré tel
 * que la personne concernée le perçoit.
 */
export function deltaE(a: string, b: string, deficiency?: Deficiency): number {
  const view = (hex: string) =>
    oklab(deficiency ? simulateLinear(linearRgb(hex), deficiency) : linearRgb(hex));
  const [l1, a1, b1] = view(a);
  const [l2, a2, b2] = view(b);
  return 100 * Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}
