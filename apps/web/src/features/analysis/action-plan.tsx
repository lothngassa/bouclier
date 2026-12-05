import type { Verdict } from "@bouclier/core";
import Link from "next/link";

/** Consignes déterministes du moteur (jamais rédigées par l'IA, ADR-0003). */
export function ActionPlan({ actions, verdict }: { actions: readonly string[]; verdict: Verdict }) {
  return (
    <section aria-labelledby="actions-title" className="rounded-[3px] bg-ink p-6 text-sheet sm:p-8">
      <p className="kicker !text-sheet/50">Procédure</p>
      <h3 id="actions-title" className="mt-1 font-serif text-3xl">
        Que faire maintenant
      </h3>
      <ol className="mt-6 space-y-4">
        {actions.map((action, i) => (
          <li key={action} className="grid grid-cols-[2rem_1fr] gap-3 text-[15.5px] leading-snug">
            <span className="font-mono text-sm text-sheet/50">{String(i + 1).padStart(2, "0")}</span>
            <span>{action}</span>
          </li>
        ))}
      </ol>
      {verdict !== "clear" && (
        <p className="mt-6 border-t border-sheet/15 pt-4 text-[13px] text-sheet/60">
          Le virement est déjà parti ?{" "}
          <Link href="/urgence" className="text-sheet underline underline-offset-4">
            Suivez la procédure d&apos;urgence
          </Link>
          .
        </p>
      )}
    </section>
  );
}
