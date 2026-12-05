import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertMarkIcon,
  ArrowRightIcon,
  BankIcon,
  BoxIcon,
  BuildingIcon,
  CheckIcon,
  ChevronRightIcon,
  GlobeIcon,
  LayersIcon,
  MessageIcon,
  ReportIcon,
  SearchIcon,
  SenderIcon,
} from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatEuros, loadOverview, type RequestRow } from "@/features/overview/data";
import { DotWave } from "@/features/overview/dot-wave";
import styles from "@/features/overview/overview.module.css";
import {
  ScoreRing,
  TrendChart,
  VERDICT_HEADLINE,
  VERDICT_LABEL,
  VerdictBadge,
  VerdictPill,
} from "@/features/overview/parts";

export const metadata: Metadata = {
  title: "Vue d'ensemble",
  description: "Le centre de contrôle des paiements : demandes à examiner, verdicts et risques.",
};

const ROW_ICON = { building: BuildingIcon, layers: LayersIcon, box: BoxIcon } satisfies Record<
  RequestRow["icon"],
  unknown
>;

const CHECK_ICON = { iban: BankIcon, sender: SenderIcon, domain: GlobeIcon, message: MessageIcon } as const;

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

function riskLead(score: number): string {
  if (score >= 85) return "Risque de fraude très élevé.";
  if (score >= 55) return "Risque de fraude élevé.";
  if (score >= 20) return "Un contrôle est nécessaire.";
  return "Aucun signal majeur, sans garantie.";
}

export default async function OverviewPage() {
  const { latest, kpis, rows, trend } = await loadOverview();
  const alertsLine =
    latest.alerts > 0
      ? `${plural(latest.alerts, "constat")} d’alerte ${latest.alerts > 1 ? "détectés" : "détecté"}.`
      : "Aucun constat d’alerte.";

  return (
    <div className={styles.page}>
      {/* ---------------------------------------------------------- Téléphone */}
      <section className={styles.mobile} aria-label="Dernière analyse">
        <ScoreRing score={latest.score} />
        <VerdictBadge verdict={latest.verdict} className={styles.mobileBadge} />
        <h1 className={styles.mobileTitle}>{VERDICT_HEADLINE[latest.verdict]}</h1>
        <p className={styles.mobileLead}>{riskLead(latest.score)}</p>
        <ul className={styles.checks} aria-label="Contrôles">
          {latest.checks.map((check) => {
            const Glyph = CHECK_ICON[check.category];
            return (
              <li key={check.category} className={styles.check}>
                <Glyph />
                <span>{check.label}</span>
                {check.alert ? (
                  <AlertMarkIcon className={styles.checkAlert} strokeWidth={4} />
                ) : (
                  <CheckIcon className={styles.checkOk} strokeWidth={2.8} />
                )}
                <span className="sr-only">{check.alert ? " : alerte" : " : conforme"}</span>
              </li>
            );
          })}
        </ul>
        <Link href="/analyser" className={styles.report}>
          <ReportIcon />
          Voir le rapport
        </Link>
        <p className={styles.demoNote}>Analyse de démonstration</p>
      </section>

      {/* ---------------------------------------------------------- Ordinateur */}
      <div className={styles.desktop}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Vue d’ensemble</h1>
            <p className={styles.subtitle}>
              Votre centre de contrôle des paiements
              <span className={styles.demoChip}>Démonstration</span>
            </p>
          </div>
          <div className={styles.actions}>
            <Link href="/analyser" className={styles.round} aria-label="Analyser une demande">
              <SearchIcon className={styles.roundIcon} />
            </Link>
            <ThemeToggle className={styles.round} iconClassName={styles.roundIcon} />
          </div>
        </header>

        <dl className={styles.kpis}>
          <div className={styles.kpi}>
            <dt className={styles.kpiLabel}>Demandes à examiner</dt>
            <dd className={styles.kpiValue}>{kpis.toReview}</dd>
          </div>
          <div className={styles.kpi}>
            <dt className={styles.kpiLabel}>Retenus avant vérification</dt>
            <dd className={styles.kpiValue}>{formatEuros(kpis.held)}</dd>
          </div>
          <div className={styles.kpi}>
            <dt className={styles.kpiLabel}>Sans signal majeur</dt>
            <dd className={styles.kpiValue}>{formatEuros(kpis.clear)}</dd>
          </div>
        </dl>

        <section className={styles.hero} aria-label="Dernière analyse">
          <ScoreRing score={latest.score} />
          <span className={styles.heroDivider} aria-hidden="true" />
          <div className={styles.heroText}>
            <VerdictBadge verdict={latest.verdict} />
            <h2 className={styles.heroTitle}>{VERDICT_HEADLINE[latest.verdict]}</h2>
            <p className={styles.heroLead}>{alertsLine}</p>
            <Link href="/analyser" className={styles.detail}>
              Voir le détail
              <ArrowRightIcon />
            </Link>
          </div>
          <DotWave className={styles.wave} />
        </section>

        <div className={styles.lower}>
          <section aria-labelledby="demandes">
            <div className={styles.sectionHead}>
              <h2 id="demandes" className={styles.sectionTitle}>
                Demandes récentes
              </h2>
              <Link href="/analyser" className={styles.seeAll}>
                Voir tout
                <ArrowRightIcon />
              </Link>
            </div>
            <ul className={styles.table}>
              {rows.map((row) => {
                const Glyph = ROW_ICON[row.icon];
                return (
                  <li key={row.id}>
                    <Link
                      href="/analyser"
                      className={styles.row}
                      aria-label={`${row.name}, ${formatEuros(row.amount)}, ${VERDICT_LABEL[row.verdict]}`}
                    >
                      <Glyph className={styles.rowIcon} strokeWidth={1.6} />
                      <span className={styles.rowName}>{row.name}</span>
                      <span className={styles.rowAmount}>{formatEuros(row.amount)}</span>
                      <VerdictPill verdict={row.verdict} className={styles.rowPill} />
                      <ChevronRightIcon className={styles.rowChevron} strokeWidth={2} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={styles.chart} aria-labelledby="evolution">
            <h2 id="evolution" className={styles.chartTitle}>
              Évolution des verdicts <span>(30 jours)</span>
            </h2>
            <TrendChart points={trend.points} />
            <p className={styles.chartFigure}>
              <span className={styles.chartValue}>{trend.last}&nbsp;%</span>
              <span className={styles.chartLabel}>sans signal majeur</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
