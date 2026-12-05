import { AI_RISK_CAP, type AnalysisReport, type Finding } from "@bouclier/core";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import styles from "./atelier.module.css";
import { InfoIcon } from "./icons";
import { isAlert, plural, riskShares } from "./report-text";
import { SeverityTag } from "./severity-tag";

const percent = (weight: number) => `${Math.round(weight * 100)} %`;
const AI_CAP = Math.round(AI_RISK_CAP * 100);

function Bars({ findings, ai = false }: Readonly<{ findings: readonly Finding[]; ai?: boolean }>) {
  return (
    <ul className={cn(styles.bars, ai && styles.barsAi)}>
      {findings.map((f, i) => {
        const fill = {
          width: `${Math.max(2, f.weight * 100)}%`,
          animationDelay: `${i * 60}ms`,
        } as CSSProperties;
        return (
          <li key={`${f.ruleId}-${f.title}`} className={styles.bar}>
            <span className={styles.barLabel}>
              <span className={styles.barTitle}>{f.title}</span>
              <span className={styles.barMeta}>
                {f.ruleId}
                <SeverityTag severity={f.severity} />
              </span>
            </span>
            <span className={styles.barTrack} aria-hidden="true">
              <span className={styles.barFill} style={fill} />
            </span>
            <span className={styles.barValue}>{percent(f.weight)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Ce qui fait monter le risque, en deux groupes : les règles déterministes, puis la relecture
 * par l'IA, à part et hachurée, puisque sa part est plafonnée par le moteur (ADR-0003).
 */
export function RiskBreakdown({ report }: Readonly<{ report: AnalysisReport }>) {
  const byWeight = report.findings
    .filter((f) => isAlert(f) && f.weight > 0)
    .toSorted((a, b) => b.weight - a.weight);
  const rules = byWeight.filter((f) => f.source === "rule");
  const ai = byWeight.filter((f) => f.source === "ai");
  if (byWeight.length === 0) return null;
  const shares = riskShares(report.findings);

  return (
    <section className={styles.card} aria-labelledby="risk-breakdown-title">
      <h3 id="risk-breakdown-title" className={styles.h3}>
        Ce qui fait monter le risque
      </h3>
      <p className={styles.sub}>Poids de chaque signal, combinés en un indice unique (OU probabiliste).</p>

      <p className={styles.groupHead}>
        <span>Règles déterministes</span>
        <span className={styles.mono}>{shares.rules} / 100 à elles seules</span>
      </p>
      <Bars findings={rules} />

      <p className={cn(styles.groupHead, styles.groupAi)}>
        <span>Relecture IA (Claude)</span>
        <span className={styles.mono}>
          +{plural(shares.ai, "point")}
          {ai.length > 0 && `, plafond ${AI_CAP}`}
        </span>
      </p>
      {ai.length > 0 ? (
        <Bars findings={ai} ai />
      ) : (
        <p className={styles.aiOff}>
          <InfoIcon />
          {report.meta.reviewer === "ai"
            ? "Claude a relu le message sans relever de signal supplémentaire."
            : `Non active sur cette analyse : le verdict repose sur les règles seules. Active, sa part s'affiche ici à part, hachurée, plafonnée à ${AI_CAP} points : elle ne peut pas déclencher un STOP à elle seule.`}
        </p>
      )}
      <div className={styles.axis} aria-hidden="true">
        <span>0 %</span>
        <span>50 %</span>
        <span>100 %</span>
      </div>
    </section>
  );
}
