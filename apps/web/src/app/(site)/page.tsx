import Link from "next/link";
import { Suspense } from "react";
import { BlindSpot } from "@/features/landing/blind-spot";
import { HowItReads } from "@/features/landing/how-it-reads";
import { MarketIndicators } from "@/features/landing/market-indicators";
import { Specimen } from "@/features/landing/specimen";

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-7xl gap-16 px-5 pt-16 pb-24 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-24">
        <div className="lg:pt-8">
          <p className="kicker">Pare-feu des virements pour PME</p>
          <h1 className="mt-4 font-serif text-[3.4rem] leading-[0.98] tracking-tight sm:text-7xl">
            Un second regard sur chaque RIB, <em className="text-ink-3">avant</em> le virement.
          </h1>
          <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-ink-2">
            Collez l&apos;email qui demande le paiement. Bouclier vérifie l&apos;expéditeur, le domaine, le
            compte bancaire et le message, puis rend un verdict clair et expliqué, en quelques secondes.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/analyser"
              className="rounded-md bg-ink px-6 py-3.5 text-[15px] font-medium text-sheet transition hover:bg-ink-2"
            >
              Analyser une demande
            </Link>
            <Link
              href="/domaine"
              className="rounded-md border border-rule px-6 py-3.5 text-[15px] font-medium text-ink transition hover:border-ink"
            >
              Mon domaine est-il usurpable ?
            </Link>
          </div>
          <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6 border-t border-rule pt-6">
            {[
              ["Sans installation", "un navigateur suffit"],
              ["Sans conservation", "rien n'est stocké"],
              ["Vérifications passives", "données publiques"],
            ].map(([title, text]) => (
              <div key={title}>
                <dt className="text-[13.5px] font-medium">{title}</dt>
                <dd className="mt-0.5 text-[12.5px] text-ink-3">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <Suspense fallback={<div className="sheet h-[34rem] rounded-[3px]" />}>
            <Specimen />
          </Suspense>
          <p className="mt-6 text-[12px] text-ink-3">
            Exemple réel du moteur sur un scénario de démonstration. Les domaines sont fictifs, leurs données
            DNS sont simulées.
          </p>
        </div>
      </section>

      <MarketIndicators />
      <BlindSpot />
      <HowItReads />

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-8 rounded-md bg-ink px-8 py-14 text-sheet sm:px-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <h2 className="font-serif text-4xl leading-tight sm:text-5xl">
            La prochaine demande de changement de RIB passe d&apos;abord par Bouclier.
          </h2>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link
              href="/analyser"
              className="rounded-md bg-sheet px-6 py-3.5 text-[15px] font-medium text-ink hover:bg-paper"
            >
              Analyser une demande
            </Link>
            <Link
              href="/urgence"
              className="rounded-md border border-sheet/30 px-6 py-3.5 text-[15px] font-medium text-sheet hover:border-sheet"
            >
              J&apos;ai déjà payé
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
