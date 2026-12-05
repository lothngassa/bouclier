"use client";

import { useEffect, useRef } from "react";

/*
 * Vague de points des maquettes : un ruban de points qui se vrille, fin à gauche, large et
 * lumineux à droite. Dessinée une fois par taille et par thème (aucune animation continue).
 *
 * Repère de dessin : 600 x 320 « pixels maquette », origine en x 1072, y 272 de la maquette PC.
 * Les nœuds des courbes sont donnés en [x / 600, y].
 */

const W = 600;
const H = 320;

type Curve = (s: number) => number;

/** Courbe lisse (Hermite, tangentes de Catmull-Rom) passant par des points [s, y]. */
function curve(knots: readonly (readonly [number, number])[]): Curve {
  const at = (j: number) => knots[Math.max(0, Math.min(knots.length - 1, j))] ?? [0, 0];
  return (s) => {
    let i = 0;
    while (i < knots.length - 2 && at(i + 1)[0] < s) i++;
    const [s0, y0] = at(i);
    const [s1, y1] = at(i + 1);
    const [sp, yp] = at(i - 1);
    const [sn, yn] = at(i + 2);
    const h = s1 - s0;
    const m0 = (y1 - yp) / Math.max(1e-6, s1 - sp);
    const m1 = (yn - y0) / Math.max(1e-6, sn - s0);
    const t = Math.max(0, Math.min(1, (s - s0) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1
    );
  };
}

// Bord supérieur : sous la crête avant le croisement, puis grand arc jusqu'au sommet.
const UPPER = curve([
  [0.08, 292],
  [0.25, 264],
  [0.37, 226],
  [0.465, 184],
  [0.55, 132],
  [0.62, 88],
  [0.7, 48],
  [0.78, 26],
  [0.85, 24],
  [0.92, 46],
  [1, 96],
]);
// Crête lumineuse : au-dessus du bord avant le croisement, puis ligne basse jusqu'à droite.
const CREST = curve([
  [0.08, 199],
  [0.25, 193],
  [0.37, 189],
  [0.465, 184],
  [0.55, 166],
  [0.62, 150],
  [0.72, 140],
  [0.85, 160],
  [0.93, 185],
  [1, 215],
]);
// Nappe arrière, sous la crête.
const LOWER = curve([
  [0.465, 190],
  [0.55, 215],
  [0.7, 250],
  [0.85, 280],
  [1, 292],
]);

const START = 0.08;
const CROSS = 0.465;

interface Palette {
  readonly dot: readonly [number, number, number];
  readonly hot: readonly [number, number, number];
  readonly alpha: number;
  /** Opacité de la nappe arrière. */
  readonly back: number;
  /** Largeur du fondu de l'extrémité droite (en fraction de la largeur). */
  readonly fadeOut: number;
  readonly glow: boolean;
}

const PALETTES: Record<"dark" | "light", Palette> = {
  dark: { dot: [20, 104, 255], hot: [130, 196, 255], alpha: 0.95, back: 0.85, fadeOut: 0.05, glow: true },
  light: { dot: [34, 138, 253], hot: [0, 112, 250], alpha: 1, back: 1, fadeOut: 0.16, glow: false },
};

function draw(canvas: HTMLCanvasElement) {
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const palette = PALETTES[theme];
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform((rect.width * ratio) / W, 0, 0, (rect.height * ratio) / H, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = palette.glow ? "lighter" : "source-over";

  const dot = (x: number, y: number, r: number, light: number, alpha: number) => {
    if (alpha <= 0.01) return;
    const mix = (i: 0 | 1 | 2) => Math.round(palette.dot[i] + (palette.hot[i] - palette.dot[i]) * light);
    ctx.fillStyle = `rgba(${mix(0)},${mix(1)},${mix(2)},${Math.min(1, alpha)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Thème clair : nuage bleu clair sous les points, autour du croisement.
  if (!palette.glow) {
    const halo = ctx.createRadialGradient(CROSS * W, 178, 0, CROSS * W, 178, 72);
    halo.addColorStop(0, "rgba(40,140,255,0.34)");
    halo.addColorStop(1, "rgba(40,140,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(CROSS * W - 72, 106, 144, 144);
  }

  // Colonnes plus serrées à gauche (perspective), plus espacées à droite.
  const columns = 150;
  const xs = Array.from({ length: columns }, (_, c) => {
    const k = c / (columns - 1);
    return START + (1 - START) * Math.pow(k, 1.25);
  });

  // Nappe principale, entre le bord supérieur et la crête. Avant le croisement, la nappe
  // est vue en perspective : les colonnes penchent (« / ») au lieu d'être verticales.
  const sheetDot = (s: number, t: number) => {
    const fadeIn = Math.min(1, (s - START) / 0.14, 0.35 + (1 - s) / palette.fadeOut);
    const twist = Math.exp(-Math.pow((s - CROSS) / 0.04, 2));
    // La crête ne s'allume qu'après le croisement ; avant, c'est le bord avant qui brille.
    const crestGain = 0.2 + 0.8 * Math.min(1, Math.max(0, (s - CROSS + 0.06) / 0.06));
    // Bord avant : très lumineux sur sa montée, de la gauche du croisement jusqu'au sommet.
    const rise = Math.exp(-Math.pow((s - 0.45) / 0.15, 2));
    const y = UPPER(s) + (CREST(s) - UPPER(s)) * t;
    const crest = Math.pow(t, 8) * crestGain;
    const edge = Math.pow(1 - t, 16) * (0.3 + 0.7 * rise);
    const light = Math.min(1, crest + twist * 0.35 + edge);
    const size = 0.55 + 0.7 * s + crest * 0.45 + edge * 0.5;
    const body = 0.45 + 0.4 * s;
    dot(s * W, y, size, light, palette.alpha * fadeIn * Math.max(body, crest, edge));
  };
  const rows = 26;
  for (const column of xs) {
    const lean = 0.07 * Math.min(1, Math.max(0, (CROSS - column) / 0.15));
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1);
      const s = column + lean * (t - 1);
      if (s >= START) sheetDot(s, t);
    }
  }

  // Nappe arrière, sous la crête : plus discrète, s'efface vers le bas.
  const back = 12;
  for (const s of xs) {
    if (s < CROSS) continue;
    const x = s * W;
    const fadeIn = Math.min(1, (s - CROSS) / 0.12);
    for (let r = 1; r < back; r++) {
      const t = r / (back - 1);
      const y = CREST(s) + (LOWER(s) - CREST(s)) * t;
      dot(x, y, 0.5 + 0.55 * s, 0.05, palette.alpha * palette.back * (1 - t * 0.8) * fadeIn);
    }
  }

  // Lueurs : bord avant (montée vers le sommet) et crête. Halo bleu clair en thème clair.
  const stroke = (path: Curve, from: number, to: number, color: string, width: number, blur: number) => {
    ctx.filter = blur > 0 ? `blur(${blur}px)` : "none";
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let c = 0; c <= 90; c++) {
      const s = from + (c / 90) * (to - from);
      if (c === 0) ctx.moveTo(s * W, path(s));
      else ctx.lineTo(s * W, path(s));
    }
    ctx.stroke();
    ctx.filter = "none";
  };
  if (palette.glow) {
    stroke(UPPER, 0.24, 0.66, "rgba(20,110,255,0.8)", 18, 14);
    stroke(UPPER, 0.26, 0.66, "rgba(30,120,255,0.75)", 8, 6);
    stroke(UPPER, 0.32, 0.62, "rgba(120,190,255,0.85)", 2, 1.5);
    stroke(CREST, 0.46, 0.97, "rgba(40,130,255,0.5)", 4, 5);
  } else {
    stroke(UPPER, 0.26, 0.66, "rgba(30,130,255,0.3)", 8, 7);
    stroke(CREST, 0.3, 0.6, "rgba(90,170,255,0.22)", 26, 18);
  }
}

export function DotWave({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const redraw = () => draw(canvas);
    redraw();
    const size = new ResizeObserver(redraw);
    size.observe(canvas);
    const theme = new MutationObserver(redraw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      size.disconnect();
      theme.disconnect();
    };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
