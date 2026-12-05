import type { DmarcPolicy, DomainFacts, SpfPolicy } from "@bouclier/core";
import type { CSSProperties } from "react";
import { AlertMarkIcon, CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import styles from "./atelier.module.css";
import { plural } from "./report-text";

const MAX_DAYS = 365 * 20;
const DANGER_DAYS = 30;
const pos = (days: number) => (Math.log10(Math.max(1, days)) / Math.log10(MAX_DAYS)) * 100;

/** Repères de l'échelle ; « 5 ans » n'apparaît que sur ordinateur, faute de place. */
const TICKS = [
  { days: 1, label: "1 j", edge: "start" },
  { days: 30, label: "1 mois" },
  { days: 365, label: "1 an" },
  { days: 365 * 5, label: "5 ans", wide: true },
  { days: MAX_DAYS, label: "20 ans", edge: "end" },
] as const;

const SPF: Record<SpfPolicy, string> = {
  strict: "strict",
  soft: "souple",
  neutral: "neutre",
  open: "ouvert",
};

function ageLabel(days: number) {
  if (days < 60) return plural(days, "jour");
  if (days < 730) return `${Math.round(days / 30)} mois`;
  return `${Math.floor(days / 365)} ans`;
}

function protections(domain: DomainFacts) {
  const spf = (policy: SpfPolicy | undefined) => (policy ? SPF[policy] : "présent");
  const dmarc = (policy: DmarcPolicy | undefined) => (policy ? `p=${policy}` : "présent");
  return [
    { name: "MX", ok: domain.mx, value: domain.mx ? "présent" : "absent" },
    { name: "SPF", ok: domain.spf.present, value: domain.spf.present ? spf(domain.spf.policy) : "absent" },
    {
      name: "DMARC",
      ok: domain.dmarc.present,
      value: domain.dmarc.present ? dmarc(domain.dmarc.policy) : "absent",
    },
  ];
}

/** Ancienneté du domaine sur une échelle logarithmique : le premier mois est la zone de danger. */
export function DomainAge({ domain, now }: Readonly<{ domain: DomainFacts; now: Date }>) {
  if (!domain.registeredAt) return null;
  const days = Math.max(
    0,
    Math.floor((now.getTime() - new Date(domain.registeredAt).getTime()) / 86_400_000),
  );
  const age = ageLabel(days);
  const young = days < DANGER_DAYS;
  const at = (d: number) => ({ left: `${pos(d)}%` }) as CSSProperties;

  return (
    <section className={cn(styles.card, styles.age)} id="preuve-domain" aria-labelledby="domain-age-title">
      <div>
        <h3 id="domain-age-title" className={styles.h3}>
          Âge du domaine expéditeur
        </h3>
        <p className={styles.sub}>
          <span className={cn(styles.mono, styles.strong)}>{domain.domain}</span> existe depuis {age}
          {domain.source === "fixture" ? " (donnée simulée, domaine fictif de démonstration)" : ""}.
        </p>
        <p className={styles.ageFigure} data-young={young} aria-hidden="true">
          {age}
        </p>
      </div>
      <div>
        <div
          className={styles.scale}
          role="img"
          aria-label={`Domaine créé il y a ${age} ; zone de danger : moins de ${DANGER_DAYS} jours.`}
        >
          <span className={styles.scaleTrack} />
          <span className={styles.scaleDanger} style={{ width: `${pos(DANGER_DAYS)}%` }}>
            <span>zone de danger</span>
          </span>
          <span className={styles.scaleDot} data-young={young} style={at(days)} />
          {TICKS.map((t) => (
            <span
              key={t.label}
              className={cn(styles.tick, "wide" in t && styles.tickWide)}
              data-edge={"edge" in t ? t.edge : undefined}
              style={at(t.days)}
            >
              {t.label}
            </span>
          ))}
        </div>
        <ul className={styles.dns} aria-label="Protections du domaine">
          {protections(domain).map((p) => (
            <li key={p.name} data-ok={p.ok}>
              <span className={styles.dnsName}>{p.name}</span>
              <span className={styles.dnsValue}>{p.value}</span>
              {p.ok ? <CheckIcon strokeWidth={2.8} /> : <AlertMarkIcon strokeWidth={4} />}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
