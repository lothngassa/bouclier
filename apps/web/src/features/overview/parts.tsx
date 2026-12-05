import type { Verdict } from "@bouclier/core";
import type { CSSProperties } from "react";
import { VerdictShieldIcon } from "@/components/ui/icons";
import styles from "./overview.module.css";

export const VERDICT_LABEL: Record<Verdict, string> = {
  stop: "STOP",
  verify: "À vérifier",
  clear: "Aucun signal",
};

export const VERDICT_HEADLINE: Record<Verdict, string> = {
  stop: "Ne payez pas.",
  verify: "Vérifiez avant de payer.",
  clear: "Aucun signal majeur détecté.",
};

const MARK = { stop: "alert", verify: "question", clear: "check" } as const;

/** Anneau de score : jauge de 300 degrés ouverte en bas, comme sur les maquettes. */
export function ScoreRing({ score }: { score: number }) {
  const sweep = Math.max(0, Math.min(100, score)) * 3;
  const style = { "--sweep": `${sweep}deg`, "--end": `${210 + sweep}deg` } as CSSProperties;
  return (
    <div className={styles.ring} style={style} role="img" aria-label={`Score de risque : ${score} sur 100`}>
      <span className={styles.ringHalo} />
      <span className={styles.ringTrack} />
      <span className={styles.ringArcGlow}>
        <span className={styles.ringArc} />
        {sweep > 0 && <span className={styles.ringCap} />}
      </span>
      <span className={styles.ringCore} aria-hidden="true">
        <span className={styles.ringScore}>{score}</span>
        <span className={styles.ringMax}>/ 100</span>
      </span>
    </div>
  );
}

export function VerdictBadge({ verdict, className = "" }: { verdict: Verdict; className?: string }) {
  return (
    <span className={`${styles.badge} ${className}`} data-verdict={verdict}>
      <VerdictShieldIcon mark={MARK[verdict]} />
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

export function VerdictPill({ verdict, className = "" }: { verdict: Verdict; className?: string }) {
  return (
    <span className={`${styles.pill} ${className}`} data-verdict={verdict}>
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

/** Courbe lissée (Catmull-Rom) passant par chaque point. */
function smoothPath(points: readonly (readonly [number, number])[]): string {
  const [first, ...rest] = points;
  if (!first) return "";
  let d = `M${first[0].toFixed(1)} ${first[1].toFixed(1)}`;
  for (let i = 0; i < rest.length; i++) {
    const p0 = points[Math.max(0, i - 1)] ?? first;
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]?.toFixed(1)} ${c1[1]?.toFixed(1)} ${c2[0]?.toFixed(1)} ${c2[1]?.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Courbe de la carte « Évolution des verdicts ». Repère en pixels maquette de la carte
 * (495 x 278) : la courbe part de x 30, y 165 et finit en x 457, y 67, comme la maquette.
 */
export function TrendChart({ points }: { points: readonly number[] }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const coords = points.map((value, i) => {
    const x = 30 + (i / Math.max(1, points.length - 1)) * 427;
    const y = 165 - ((value - min) / span) * 98;
    return [x, y] as const;
  });
  const line = smoothPath(coords);
  const end = coords.at(-1) ?? [457, 67];
  return (
    <svg className={styles.chartSvg} viewBox="0 0 495 278" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--brand-strong)", stopOpacity: 0.42 }} />
          <stop offset="1" style={{ stopColor: "var(--brand-strong)", stopOpacity: 0 }} />
        </linearGradient>
        <linearGradient id="trend-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "#fff", stopOpacity: 0 }} />
          <stop offset="0.45" style={{ stopColor: "#fff", stopOpacity: 0.35 }} />
          <stop offset="1" style={{ stopColor: "#fff", stopOpacity: 1 }} />
        </linearGradient>
        <mask id="trend-mask">
          <rect width="495" height="278" fill="url(#trend-fade)" />
        </mask>
        <filter id="trend-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <path d={`${line} L${end[0]} 278 L30 278 Z`} fill="url(#trend-fill)" mask="url(#trend-mask)" />
      <path
        d={line}
        fill="none"
        style={{ stroke: "var(--brand-strong)" }}
        strokeWidth="3.4"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={end[0]}
        cy={end[1]}
        r="9"
        style={{ fill: "var(--brand-light)" }}
        opacity="0.5"
        filter="url(#trend-glow)"
      />
      <circle cx={end[0]} cy={end[1]} r="4.2" style={{ fill: "var(--brand-highlight)" }} />
    </svg>
  );
}
