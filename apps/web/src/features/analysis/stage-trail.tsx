import type { StageId } from "@bouclier/core";
import { cn } from "@/lib/cn";
import { type AnalysisState, STAGE_ORDER } from "./use-analysis";

const LABELS: Record<StageId, string> = {
  parse: "Lecture du message",
  iban: "Compte bancaire",
  sender: "Expéditeur",
  domain: "Domaine (DNS, registre)",
  message: "Ingénierie sociale",
  verdict: "Verdict",
};

/** Fil de l'enquête : chaque étape s'allume quand le serveur la termine réellement. */
export function StageTrail({ stages }: { stages: AnalysisState["stages"] }) {
  return (
    <ol
      className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-rule bg-rule sm:grid-cols-6"
      aria-label="Progression de l'analyse"
    >
      {STAGE_ORDER.map((id, i) => {
        const { status, note } = stages[id];
        return (
          <li
            key={id}
            className={cn("bg-sheet px-3 py-2.5 transition-colors", status === "running" && "bg-accent-soft")}
          >
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "grid h-4 w-4 place-items-center rounded-full font-mono text-[9px]",
                  status === "done" && "bg-ink text-sheet",
                  status === "running" && "animate-pulse bg-accent text-sheet",
                  status === "skipped" && "border border-rule text-ink-3",
                  status === "pending" && "border border-rule text-ink-3",
                )}
                aria-hidden
              >
                {status === "done" ? "✓" : i + 1}
              </span>
              <span className="kicker !text-[9.5px]">
                {status === "skipped"
                  ? "sans objet"
                  : status === "done"
                    ? "fait"
                    : status === "running"
                      ? "en cours"
                      : "à venir"}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] leading-tight font-medium">{LABELS[id]}</p>
            {note && <p className="mt-0.5 text-[11px] leading-tight text-ink-3">{note}</p>}
          </li>
        );
      })}
    </ol>
  );
}
