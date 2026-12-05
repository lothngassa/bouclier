import type { DomainFacts } from "@bouclier/core";

const MAX_DAYS = 365 * 20;
const pos = (days: number) => (Math.log10(Math.max(1, days)) / Math.log10(MAX_DAYS)) * 100;
const TICKS = [
  [1, "1 j"],
  [30, "1 mois"],
  [180, "6 mois"],
  [365, "1 an"],
  [365 * 5, "5 ans"],
  [MAX_DAYS, "20 ans"],
] as const;

function ageLabel(days: number) {
  if (days < 60) return `${days} jour${days > 1 ? "s" : ""}`;
  if (days < 730) return `${Math.round(days / 30)} mois`;
  return `${Math.floor(days / 365)} ans`;
}

/** Ancienneté du domaine sur une échelle logarithmique : les premiers jours sont la zone de danger. */
export function DomainAge({ domain, now }: { domain: DomainFacts; now: Date }) {
  if (!domain.registeredAt) return null;
  const days = Math.max(
    0,
    Math.floor((now.getTime() - new Date(domain.registeredAt).getTime()) / 86_400_000),
  );
  const x = pos(days);

  return (
    <section aria-labelledby="domain-age-title" className="sheet rounded-[3px] p-6">
      <h3 id="domain-age-title" className="font-serif text-2xl">
        Âge du domaine expéditeur
      </h3>
      <p className="mt-1 text-sm text-ink-3">
        <span className="font-mono text-ink">{domain.domain}</span> existe depuis {ageLabel(days)}
        {domain.source === "fixture" ? " (donnée simulée, domaine fictif de démonstration)" : ""}.
      </p>
      <div
        className="relative mt-10 mb-8 h-2"
        role="img"
        aria-label={`Domaine créé il y a ${ageLabel(days)} ; zone de danger : moins de 30 jours.`}
      >
        <div className="absolute inset-0 rounded-full bg-rule-2" />
        <div
          className="absolute inset-y-0 left-0 rounded-l-full bg-sev-low"
          style={{ width: `${pos(30)}%` }}
        />
        <div
          className="absolute inset-y-0 bg-rule"
          style={{ left: `${pos(30)}%`, width: `${pos(180) - pos(30)}%` }}
        />
        <span className="absolute -top-6 font-mono text-[10px] text-stop" style={{ left: 0 }}>
          zone de danger
        </span>
        <span
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sheet bg-ink"
          style={{ left: `${x}%` }}
        />
        <span
          className="absolute -top-7 -translate-x-1/2 font-mono text-[11px] font-semibold whitespace-nowrap"
          style={{ left: `${x}%` }}
        >
          {ageLabel(days)}
        </span>
        {TICKS.map(([d, label]) => (
          <span
            key={label}
            className="absolute top-4 -translate-x-1/2 font-mono text-[10px] text-ink-3"
            style={{ left: `${pos(d)}%` }}
          >
            {label}
          </span>
        ))}
      </div>
    </section>
  );
}
