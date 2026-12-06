import Link from "next/link";
import { BlindSpot } from "@/features/landing/blind-spot";
import { DemoVideo } from "@/features/landing/demo-video";
import { Hero, Pledges } from "@/features/landing/hero";
import { HowItReads } from "@/features/landing/how-it-reads";
import page from "@/features/landing/landing.module.css";
import { MarketIndicators } from "@/features/landing/market-indicators";
import { Proofs } from "@/features/landing/proofs";
import { Team } from "@/features/landing/team";

/**
 * Accueil et page publique : le produit sur un vrai rapport du moteur, la démo filmée, les
 * chiffres du marché sourcés, l'angle mort de la vérification du bénéficiaire, le principe
 * « l'IA explique », puis les preuves (code, tests, sécurité, sources) et l'équipe.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <div className={page.wrap}>
        <Pledges />
        <DemoVideo />
        <MarketIndicators />
        <BlindSpot />
        <HowItReads />
        <Proofs />
        <Team />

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
