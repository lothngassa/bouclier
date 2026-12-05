import type { StageId } from "@bouclier/core";
import type { Ref } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import styles from "./atelier.module.css";
import { type AnalysisState, STAGE_ORDER, type StageStatus } from "./use-analysis";

const LABELS: Record<StageId, string> = {
  parse: "Lecture du message",
  iban: "Compte bancaire",
  sender: "Expéditeur",
  domain: "Domaine (DNS, registre)",
  message: "Ingénierie sociale",
  verdict: "Verdict",
};

const WORDS: Record<StageStatus, string> = {
  done: "fait",
  running: "en cours",
  pending: "à venir",
  skipped: "sans objet",
};

/**
 * Trajet de l'analyse : chaque étape s'allume quand le serveur la termine réellement. Une fois
 * le verdict rendu, il se réduit à une ligne (masquée sur téléphone, où le verdict suit).
 */
export function StageTrail({
  stages,
  compact = false,
  ref,
}: Readonly<{
  stages: AnalysisState["stages"];
  compact?: boolean;
  ref?: Ref<HTMLOListElement>;
}>) {
  return (
    <ol
      ref={ref}
      tabIndex={-1}
      className={cn(styles.trail, compact && styles.trailCompact, "no-print")}
      aria-label="Progression de l'analyse"
    >
      {STAGE_ORDER.map((id, i) => {
        const { status, note } = stages[id];
        return (
          <li key={id} data-status={status}>
            <span className={styles.trailDot} aria-hidden="true">
              {status === "done" ? <CheckIcon strokeWidth={2.8} /> : i + 1}
            </span>
            <span className={styles.trailText}>
              <span className={styles.trailWord}>{WORDS[status]}</span>
              <span className={styles.trailLabel}>{LABELS[id]}</span>
              {note && !compact && <span className={styles.trailNote}>{note}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
