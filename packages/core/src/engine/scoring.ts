import type { AlertSeverity, Finding, Verdict } from "../model/types.ts";

/**
 * Combinaison des constats en un score de risque.
 *
 * On utilise un "noisy-OR" : chaque constat est une cause indépendante de fraude avec une
 * probabilité w. Le risque global vaut 1 - Π(1 - w). Propriétés utiles :
 * - un seul constat critique suffit à faire monter le risque ;
 * - plusieurs signaux faibles s'additionnent sans jamais dépasser 100 ;
 * - l'ordre des constats n'a aucune influence.
 *
 * Les signaux de l'IA sont combinés à part et plafonnés (AI_RISK_CAP) : l'IA peut alerter,
 * jamais faire baisser le risque, et ne peut pas à elle seule dépasser le seuil "stop"
 * sans au moins un constat déterministe (ADR-0003).
 */

export const AI_RISK_CAP = 0.5;

export const AI_WEIGHTS = {
  critical: 0.45,
  high: 0.3,
  medium: 0.15,
  low: 0.05,
} as const satisfies Record<AlertSeverity, number>;

export const THRESHOLDS = { stop: 55, verify: 20 } as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function noisyOr(weights: readonly number[]): number {
  return 1 - weights.reduce((acc, w) => acc * (1 - clamp01(w)), 1);
}

export function riskScore(findings: readonly Finding[]): number {
  const ruleRisk = noisyOr(findings.filter((f) => f.source === "rule").map((f) => f.weight));
  const aiRisk = Math.min(
    AI_RISK_CAP,
    noisyOr(findings.filter((f) => f.source === "ai").map((f) => f.weight)),
  );
  return Math.round(100 * (1 - (1 - ruleRisk) * (1 - aiRisk)));
}

export function verdictFor(score: number): Verdict {
  if (score >= THRESHOLDS.stop) return "stop";
  if (score >= THRESHOLDS.verify) return "verify";
  return "clear";
}
