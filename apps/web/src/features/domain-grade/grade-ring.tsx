import type { Grade } from "@bouclier/core";
import type { CSSProperties } from "react";
import styles from "./domain-grade.module.css";

/**
 * Jauge de protection : l'anneau de 300 degrés de la Vue d'ensemble, la note au centre et le
 * score dessous. L'arc se dessine à l'arrivée du résultat (désactivé si l'utilisateur réduit
 * les animations). Sans score, l'anneau tourne : lecture en cours.
 */
export function GradeRing({ grade, score }: { readonly grade?: Grade; readonly score?: number }) {
  if (grade === undefined || score === undefined) {
    return (
      <div className={styles.ring} data-loading="" aria-hidden="true">
        <span className={styles.ringHalo} />
        <span className={styles.ringTrack} />
        <span className={styles.ringGlow}>
          <span className={styles.ringArc} />
        </span>
        <span className={styles.ringCore} />
      </div>
    );
  }
  const sweep = Math.max(0, Math.min(100, score)) * 3;
  return (
    <div
      className={styles.ring}
      style={{ "--sweep-to": `${sweep}deg` } as CSSProperties}
      role="img"
      aria-label={`Note ${grade}, ${score} sur 100`}
    >
      <span className={styles.ringHalo} />
      <span className={styles.ringTrack} />
      <span className={styles.ringGlow}>
        <span className={styles.ringArc} />
        {sweep > 0 && <span className={styles.ringCap} />}
      </span>
      <span className={styles.ringCore} aria-hidden="true">
        <span className={styles.ringGrade}>{grade}</span>
        <span className={styles.ringScore}>{score} / 100</span>
      </span>
    </div>
  );
}
