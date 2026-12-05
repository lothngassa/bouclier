import Link from "next/link";
import { BlindSpot } from "@/features/landing/blind-spot";
import { Hero, Pledges } from "@/features/landing/hero";
import { HowItReads } from "@/features/landing/how-it-reads";
import page from "@/features/landing/landing.module.css";
import { MarketIndicators } from "@/features/landing/market-indicators";

export default function HomePage() {
  return (
    <>
      <Hero />
      <div className={page.wrap}>
        <Pledges />
        <MarketIndicators />
        <BlindSpot />
      </div>

      <HowItReads />

      <div className={page.wrap}>
        <section className={page.final}>
          <h2 className={page.finalTitle}>
            La prochaine demande de changement de RIB passe d&apos;abord par Bouclier.
          </h2>
          <div className={page.finalActions}>
            <Link href="/analyser" className={`${page.btn} ${page.btnPrimary}`}>
              Analyser une demande
            </Link>
            <Link href="/urgence" className={`${page.btn} ${page.btnGhost}`}>
              J&apos;ai déjà payé
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
