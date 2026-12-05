import type { Finding } from "@bouclier/core";
import { SEVERITY_LABEL } from "@/components/ui/severity-badge";

const FILL = {
  critical: "bg-sev-critical",
  high: "bg-sev-high",
  medium: "bg-sev-medium",
  low: "bg-sev-low",
  pass: "bg-clear",
} as const;

/**
 * Ce qui fait monter le risque : poids de chaque signal (probabilité de fraude qu'il porte à
 * lui seul), du plus fort au plus faible. Une seule série : le titre la nomme, pas de légende.
 * La gravité est doublée par un libellé ; le tableau des constats sert de vue tabulaire.
 */
export function RiskBreakdown({ findings }: { findings: readonly Finding[] }) {
  const rows = findings
    .filter((f) => f.severity !== "pass" && f.weight > 0)
    .toSorted((a, b) => b.weight - a.weight);
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="risk-breakdown-title" className="sheet rounded-[3px] p-6">
      <h3 id="risk-breakdown-title" className="font-serif text-2xl">
        Ce qui fait monter le risque
      </h3>
      <p className="mt-1 text-sm text-ink-3">
        Poids de chaque signal, combinés en un indice unique (OU probabiliste).
      </p>
      <ul className="mt-6 space-y-2.5">
        {rows.map((f, i) => (
          <li
            key={`${f.ruleId}-${i}`}
            className="group relative grid grid-cols-[minmax(0,13rem)_1fr] items-center gap-4"
          >
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">{f.title}</p>
              <p className="font-mono text-[10.5px] text-ink-3">
                {f.ruleId}, {SEVERITY_LABEL[f.severity].toLowerCase()}
              </p>
            </div>
            <div
              className="relative flex h-6 items-center border-l border-ink-3/60"
              tabIndex={0}
              aria-label={`${f.title} : ${Math.round(f.weight * 100)} %`}
            >
              <div
                className={`h-[18px] animate-grow-x rounded-r-[4px] ${FILL[f.severity]}`}
                style={{ width: `${Math.max(2, f.weight * 100)}%`, animationDelay: `${i * 60}ms` }}
              />
              <span className="ml-2 font-mono text-[12px] text-ink-2 tabular-nums">
                {Math.round(f.weight * 100)} %
              </span>
              <div
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 hidden w-72 rounded-md bg-ink p-3 text-[12px] text-sheet shadow-lg group-focus-within:block group-hover:block"
              >
                <p className="font-mono text-[10.5px] text-sheet/60">
                  {f.ruleId}, {f.source === "ai" ? "revue IA" : "règle"}
                </p>
                <p className="mt-1">{f.detail}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div
        className="mt-3 ml-[calc(13rem+1rem)] hidden justify-between font-mono text-[10px] text-ink-3 sm:flex"
        aria-hidden
      >
        <span>0 %</span>
        <span>50 %</span>
        <span>100 %</span>
      </div>
    </section>
  );
}
