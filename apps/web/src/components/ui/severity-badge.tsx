import type { Severity } from "@bouclier/core";
import { cn } from "@/lib/cn";

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critique",
  high: "Élevé",
  medium: "Moyen",
  low: "Faible",
  pass: "Vérifié",
};

const STYLE: Record<Severity, string> = {
  critical: "bg-sev-critical text-sheet",
  high: "bg-sev-high text-sheet",
  medium: "bg-sev-medium text-ink",
  low: "bg-sev-low text-ink",
  pass: "bg-clear/12 text-clear ring-1 ring-clear/30 ring-inset",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-[4px] px-1.5 font-mono text-[10.5px] font-semibold tracking-wide uppercase",
        STYLE[severity],
      )}
    >
      {severity === "pass" ? "✓ " : ""}
      {SEVERITY_LABEL[severity]}
    </span>
  );
}
