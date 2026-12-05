import type { CSSProperties } from "react";
import styles from "./atelier.module.css";
import { LockIcon } from "./icons";

/**
 * Que faire maintenant, juste sous le verdict. Les consignes viennent du moteur, jamais de
 * l'IA (ADR-0003) : un message piégé ne peut pas les réécrire. Sur ordinateur, deux colonnes
 * lues de haut en bas.
 */
export function ActionPlan({ actions }: Readonly<{ actions: readonly string[] }>) {
  const rows = { "--rows": Math.ceil(actions.length / 2) } as CSSProperties;
  return (
    <section className={styles.actions} aria-labelledby="actions-title">
      <div className={styles.sectionHead}>
        <h2 id="actions-title" className={styles.h2}>
          Que faire maintenant
        </h2>
        <span className={styles.aside}>
          <LockIcon />
          Consignes fixes, jamais rédigées par l&apos;IA
        </span>
      </div>
      <ol className={styles.actionsList} style={rows}>
        {actions.map((action, i) => (
          <li key={action}>
            <span className={styles.number} aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span>{action}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
