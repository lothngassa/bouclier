import { SourceNote } from "@/components/ui/source-note";
import { MARKET_FACTS } from "@/content/sources";

/**
 * Quatre indicateurs, chacun sourcé. Les pourcentages portent une jauge fine (une seule série,
 * pas de légende) ; le montant n'en a pas, une jauge n'aurait pas d'échelle honnête.
 */
export function MarketIndicators() {
  return (
    <section aria-labelledby="chiffres" className="border-y border-rule bg-sheet">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="chiffres" className="max-w-xl font-serif text-4xl leading-tight">
            La fraude au faux RIB vise d&apos;abord les PME. Et elle passe.
          </h2>
          <p className="kicker">France, données publiques 2025 et 2026</p>
        </div>
        <dl className="mt-12 grid gap-px overflow-hidden rounded-md bg-rule sm:grid-cols-2 lg:grid-cols-4">
          {MARKET_FACTS.map((fact) => (
            <div key={fact.label} className="flex flex-col bg-sheet p-6">
              <dt className="order-2 mt-3 text-[14px] leading-snug text-ink-2">{fact.label}</dt>
              <dd className="order-1 flex items-baseline gap-1">
                <span className="font-serif text-6xl leading-none tabular-nums">{fact.value}</span>
                <span className="font-mono text-[15px] text-ink-3">{fact.unit}</span>
              </dd>
              {fact.unit === "%" && (
                <div aria-hidden className="order-1 mt-4 h-1 rounded-full bg-rule-2">
                  <div
                    className="h-full animate-grow-x rounded-full bg-ink"
                    style={{ width: `${fact.value}%` }}
                  />
                </div>
              )}
              <dd className="order-3 mt-auto pt-5">
                <SourceNote id={fact.source} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
