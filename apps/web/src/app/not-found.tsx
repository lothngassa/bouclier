import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Page introuvable" };

/** Adresse inconnue : une page du site, en français, qui ramène vers l'analyse ou l'accueil. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="contenu" className="mx-auto w-full max-w-7xl flex-1 px-5 py-24 sm:px-8">
        <p className="kicker">Erreur 404</p>
        <h1 className="mt-4 max-w-2xl font-serif text-5xl leading-tight tracking-tight sm:text-6xl">
          Cette page n&apos;existe pas.
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-ink-2">
          L&apos;adresse est peut-être mal saisie, ou la page a changé de place.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/analyser"
            className="rounded-md bg-ink px-6 py-3.5 text-[15px] font-medium text-sheet transition hover:bg-ink-2"
          >
            Analyser une demande
          </Link>
          <Link
            href="/"
            className="rounded-md border border-rule px-6 py-3.5 text-[15px] font-medium text-ink transition hover:border-ink"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
