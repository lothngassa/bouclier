import { type AnalysisReport, type Category, NO_GUARANTEE } from "@bouclier/core";
import Link from "next/link";
import type { ComponentType, Ref, SVGProps } from "react";
import {
  AlertMarkIcon,
  BankIcon,
  CheckIcon,
  GlobeIcon,
  MessageIcon,
  SenderIcon,
  SirenIcon,
} from "@/components/ui/icons";
import { ScoreRing, VERDICT_HEADLINE, VerdictBadge } from "@/features/overview/parts";
import styles from "./atelier.module.css";
import { InfoIcon } from "./icons";
import { alertsByCategory, formatDuration, isAlert, plural } from "./report-text";

export const CATEGORY_ICON: Record<Category, ComponentType<SVGProps<SVGSVGElement>>> = {
  iban: BankIcon,
  sender: SenderIcon,
  domain: GlobeIcon,
  message: MessageIcon,
};

/**
 * Verdict, premier écran du rapport : la composition de la Vue d'ensemble (anneau, bouclier,
 * titre), avec à droite les quatre contrôles du téléphone de référence, chacun relié à sa
 * preuve plus bas (proofs donne l'ancre de chaque contrôle).
 */
export function VerdictHero({
  report,
  proofs,
  headingRef,
}: Readonly<{
  report: AnalysisReport;
  proofs: Readonly<Record<Category, string>>;
  headingRef?: Ref<HTMLHeadingElement>;
}>) {
  const { verdict, meta } = report;
  const alerts = report.findings.filter(isAlert).length;
  const raised = alerts ? plural(alerts, "signal relevé", "signaux relevés") : "aucun signal relevé";

  return (
    <section className={styles.hero} aria-labelledby="verdict-title">
      <div className={styles.heroRing}>
        <ScoreRing score={report.score} />
      </div>
      <span className={styles.heroDivider} aria-hidden="true" />
      <div className={styles.heroText}>
        <VerdictBadge verdict={verdict} className={styles.badge} />
        <h2 id="verdict-title" ref={headingRef} tabIndex={-1} className={styles.heroTitle}>
          {VERDICT_HEADLINE[verdict]}
        </h2>
        {verdict === "clear" && (
          <p className={styles.guarantee}>
            <InfoIcon />
            {NO_GUARANTEE}
          </p>
        )}
        <p className={styles.heroLead}>{report.summary}</p>
        <p className={styles.heroMeta}>
          {meta.rulesEvaluated} règles évaluées en {formatDuration(meta.durationMs)}, {raised}
        </p>
        {verdict !== "clear" && (
          <Link href="/urgence" className={styles.urgent}>
            <SirenIcon />
            Le virement est déjà parti ? Procédure d&apos;urgence
          </Link>
        )}
      </div>
      <ul className={styles.checks} aria-label="Contrôles">
        {alertsByCategory(report.findings).map(({ category, label, alerts: count }) => {
          const Icon = CATEGORY_ICON[category];
          return (
            <li key={category}>
              <a href={`#${proofs[category]}`} className={styles.check}>
                <Icon />
                <span>
                  <span className={styles.checkName}>{label}</span>
                  <span className={styles.checkCount}>
                    {count ? plural(count, "signal", "signaux") : "conforme"}
                  </span>
                </span>
                {count ? (
                  <span className={styles.checkAlert}>
                    <AlertMarkIcon strokeWidth={4} />
                  </span>
                ) : (
                  <span className={styles.checkOk}>
                    <CheckIcon strokeWidth={2.8} />
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
