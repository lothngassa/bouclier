import type { Verdict } from "@bouclier/core";
import { cn } from "@/lib/cn";

const STAMPS: Record<Verdict, { label: string; sub: string; className: string }> = {
  stop: { label: "Stop", sub: "ne pas payer", className: "text-stop" },
  verify: { label: "À vérifier", sub: "appeler le fournisseur", className: "text-verify" },
  // Jamais « Payable » : un verdict favorable n'est pas une garantie (NO_GUARANTEE).
  clear: { label: "Aucun signal", sub: "majeur détecté", className: "text-clear" },
};

/** Tampon de verdict. Le libellé porte le sens : la couleur ne le porte jamais seule. */
export function Stamp({
  verdict,
  animate = true,
  size = "md",
}: {
  verdict: Verdict;
  animate?: boolean;
  size?: "md" | "lg";
}) {
  const s = STAMPS[verdict];
  return (
    <div
      role="img"
      aria-label={`Verdict : ${s.label}, ${s.sub}`}
      className={cn("stamp", s.className, animate && "animate-stamp")}
    >
      <span className={size === "lg" ? "text-3xl" : "text-xl"}>{s.label}</span>
      <span className="text-[9px] tracking-[0.22em]">{s.sub}</span>
    </div>
  );
}
