import type { Finding } from "@bouclier/core";
import Link from "next/link";
import { SeverityBadge } from "@/components/ui/severity-badge";

const CATEGORY = { iban: "Compte", sender: "Expéditeur", domain: "Domaine", message: "Message" } as const;

/** Vue tabulaire complète des constats : c'est aussi la version accessible des graphiques. */
export function FindingsTable({ findings }: { findings: readonly Finding[] }) {
  const rows = findings.toSorted((a, b) => b.weight - a.weight);
  return (
    <section aria-labelledby="findings-title" className="sheet overflow-hidden rounded-[3px]">
      <div className="px-6 pt-6">
        <h3 id="findings-title" className="font-serif text-2xl">
          Journal des vérifications
        </h3>
        <p className="mt-1 text-sm text-ink-3">
          Chaque constat renvoie à la règle publique qui l&apos;a produit.
        </p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="border-y border-rule bg-paper-2/60">
            <tr className="kicker">
              <th scope="col" className="px-6 py-2.5 font-normal">
                Règle
              </th>
              <th scope="col" className="px-3 py-2.5 font-normal">
                Constat
              </th>
              <th scope="col" className="px-3 py-2.5 font-normal">
                Domaine
              </th>
              <th scope="col" className="px-3 py-2.5 font-normal">
                Gravité
              </th>
              <th scope="col" className="px-6 py-2.5 text-right font-normal">
                Poids
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule-2">
            {rows.map((f, i) => (
              <tr key={`${f.ruleId}-${i}`} className="align-top">
                <td className="px-6 py-3 font-mono text-[12px] whitespace-nowrap">
                  {f.source === "ai" ? (
                    <span className="text-accent">{f.ruleId}</span>
                  ) : (
                    <Link
                      href={`/regles#${f.ruleId}`}
                      className="underline decoration-rule underline-offset-4 hover:decoration-ink"
                    >
                      {f.ruleId}
                    </Link>
                  )}
                </td>
                <td className="px-3 py-3">
                  <p className="font-medium">{f.title}</p>
                  <p className="text-ink-3">{f.detail}</p>
                  {f.simulated && (
                    <p className="mt-1 font-mono text-[10.5px] text-verify">donnée simulée (démo)</p>
                  )}
                </td>
                <td className="px-3 py-3 text-ink-2">{CATEGORY[f.category]}</td>
                <td className="px-3 py-3">
                  <SeverityBadge severity={f.severity} />
                </td>
                <td className="px-6 py-3 text-right font-mono tabular-nums">
                  {f.weight ? `${Math.round(f.weight * 100)} %` : "0"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
