import type { Finding } from "@bouclier/core";
import Link from "next/link";
import styles from "./atelier.module.css";
import { CATEGORY_LABEL } from "./report-text";
import { SeverityTag } from "./severity-tag";

/**
 * Journal des vérifications : tous les constats, du plus lourd au plus léger. Chaque règle
 * renvoie à sa fiche publique (/regles#BCL-...) ; c'est aussi la version textuelle des
 * graphiques du rapport.
 */
export function FindingsTable({ findings }: Readonly<{ findings: readonly Finding[] }>) {
  const rows = findings.toSorted((a, b) => b.weight - a.weight);
  return (
    <section className={`${styles.card} ${styles.journal}`} id="journal" aria-labelledby="findings-title">
      <h3 id="findings-title" className={styles.h3}>
        Journal des vérifications
      </h3>
      <p className={styles.sub}>Chaque constat renvoie à la règle publique qui l&apos;a produit.</p>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Règle</th>
            <th scope="col">Constat</th>
            <th scope="col">Contrôle</th>
            <th scope="col">Gravité</th>
            <th scope="col">Poids</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr key={`${f.ruleId}-${f.title}`}>
              <td>
                {f.source === "ai" ? (
                  <span className={styles.ruleAi}>{f.ruleId}</span>
                ) : (
                  <Link
                    href={`/regles#${f.ruleId}`}
                    className={styles.rule}
                    aria-label={`Règle ${f.ruleId}, voir sa fiche`}
                  >
                    {f.ruleId}
                  </Link>
                )}
              </td>
              <td className={styles.findingCell}>
                <span className={styles.findingTitle}>{f.title}</span>
                <span>{f.detail}</span>
                {f.simulated && <span className={styles.simulated}>donnée simulée (démo)</span>}
              </td>
              <td className={styles.categoryCell}>{CATEGORY_LABEL[f.category]}</td>
              <td className={styles.severityCell}>
                <SeverityTag severity={f.severity} />
              </td>
              <td className={styles.weightCell}>{f.weight ? `${Math.round(f.weight * 100)} %` : "0"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
