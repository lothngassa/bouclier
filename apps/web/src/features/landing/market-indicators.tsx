import { MARKET_FACTS } from "@/content/sources";
import styles from "./indicators.module.css";
import page from "./landing.module.css";
import { SourceLink } from "./source-link";

/** Part d'un pourcentage entre 0 et 100, pour la jauge ; rien si la valeur n'en est pas un. */
function percent(value: string, unit: string | undefined): number | undefined {
  const ratio = Number(value.replace(",", "."));
  return unit === "%" && Number.isFinite(ratio) && ratio >= 0 && ratio <= 100 ? ratio : undefined;
}

/**
 * Quatre indicateurs, chacun sourcé. Les valeurs viennent de content/sources.ts et s'affichent
 * telles quelles. Les pourcentages portent une jauge fine (une seule série, pas de légende) ;
 * le montant n'en a pas, une jauge n'aurait pas d'échelle honnête.
 */
export function MarketIndicators() {
  return (
    <section aria-labelledby="chiffres" className={page.section}>
      <p className={page.kicker}>France, données publiques 2025 et 2026</p>
      <h2 id="chiffres" className={page.title}>
        La fraude au faux RIB vise d&apos;abord les PME. Et elle passe.
      </h2>
      <ul className={styles.kpis}>
        {MARKET_FACTS.map((fact) => {
          const gauge = percent(fact.value, fact.unit);
          return (
            <li key={fact.label} className={styles.kpi}>
              <p className={styles.value}>
                <span className={styles.number}>{fact.value}</span>
                {fact.unit && <span className={styles.unit}>{fact.unit}</span>}
              </p>
              {gauge !== undefined && (
                <div className={styles.gauge} aria-hidden="true">
                  <span className="animate-grow-x" style={{ width: `${gauge}%` }} />
                </div>
              )}
              <p className={styles.label}>{fact.label}</p>
              <SourceLink id={fact.source} className={styles.source} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
