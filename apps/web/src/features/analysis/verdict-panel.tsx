import { type AnalysisReport, THRESHOLDS } from "@bouclier/core";
import { Stamp } from "@/components/ui/stamp";

const TONE = { stop: "text-stop", verify: "text-verify", clear: "text-clear" } as const;

/** Indice de risque : le chiffre est le héros, la jauge situe les deux seuils de décision. */
function RiskIndex({ score, verdict }: Pick<AnalysisReport, "score" | "verdict">) {
  return (
    <div className="min-w-[15rem] flex-1">
      <p className="kicker">Indice de risque</p>
      <p className="mt-1 flex items-baseline gap-1">
        <span className={`font-serif text-7xl leading-none tabular-nums ${TONE[verdict]}`}>{score}</span>
        <span className="font-mono text-sm text-ink-3">/ 100</span>
      </p>
      <div
        className="relative mt-4 h-2 rounded-full bg-rule-2"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        aria-label="Indice de risque"
      >
        <div
          className="absolute inset-y-0 left-0 animate-grow-x rounded-full bg-ink"
          style={{ width: `${score}%` }}
        />
        {[THRESHOLDS.verify, THRESHOLDS.stop].map((t) => (
          <span key={t} className="absolute -top-1 h-4 w-px bg-ink-3" style={{ left: `${t}%` }} aria-hidden />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 font-mono text-[10px] text-ink-3" aria-hidden>
        <span className="absolute" style={{ left: `${THRESHOLDS.verify}%`, transform: "translateX(-50%)" }}>
          vérifier
        </span>
        <span className="absolute" style={{ left: `${THRESHOLDS.stop}%`, transform: "translateX(-50%)" }}>
          stop
        </span>
      </div>
    </div>
  );
}

export function VerdictPanel({ report }: { report: AnalysisReport }) {
  return (
    <section aria-label="Verdict" className="sheet relative overflow-hidden rounded-[3px] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-8">
        <div className="max-w-xl">
          <p className="kicker">Verdict</p>
          <h2
            className={`mt-2 font-serif text-5xl leading-[1.02] tracking-tight sm:text-6xl ${TONE[report.verdict]}`}
          >
            {report.headline}
          </h2>
          <p className="mt-4 text-[17px] leading-relaxed text-ink-2">{report.summary}</p>
        </div>
        <div className="pt-2 pr-2">
          <Stamp verdict={report.verdict} size="lg" />
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-6 border-t border-rule pt-6">
        <RiskIndex score={report.score} verdict={report.verdict} />
        <dl className="grid grid-cols-3 gap-8 font-mono text-[12px]">
          <div>
            <dt className="kicker">Règles</dt>
            <dd className="mt-1 text-2xl text-ink tabular-nums">{report.meta.rulesEvaluated}</dd>
          </div>
          <div>
            <dt className="kicker">Signaux</dt>
            <dd className="mt-1 text-2xl text-ink tabular-nums">
              {report.findings.filter((f) => f.severity !== "pass").length}
            </dd>
          </div>
          <div>
            <dt className="kicker">Durée</dt>
            <dd className="mt-1 text-2xl text-ink tabular-nums">
              {(report.meta.durationMs / 1000).toFixed(1)} s
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
