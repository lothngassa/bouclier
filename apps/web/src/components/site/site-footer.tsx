import Link from "next/link";
import { ENGINE_VERSION } from "@bouclier/core";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className="no-print mt-24 border-t border-rule">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <Wordmark />
          <p className="max-w-sm text-sm text-ink-3">
            Vérifications passives sur des informations publiques. Aucune donnée conservée. Moteur v
            {ENGINE_VERSION}.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="kicker">Produit</p>
          <Link className="block text-ink-2 hover:text-ink" href="/analyser">
            Analyser un paiement
          </Link>
          <Link className="block text-ink-2 hover:text-ink" href="/domaine">
            Tester mon domaine
          </Link>
          <Link className="block text-ink-2 hover:text-ink" href="/regles">
            Catalogue des règles
          </Link>
          <Link className="block text-ink-2 hover:text-ink" href="/urgence">
            J&apos;ai déjà payé
          </Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="kicker">Développeurs</p>
          <a className="block text-ink-2 hover:text-ink" href="/api/v1/rules">
            API : /api/v1/rules
          </a>
          <a className="block text-ink-2 hover:text-ink" href="https://github.com/lothngassa/bouclier">
            Code source
          </a>
          <p className="pt-2 text-ink-3">Vibe Coding Arena II, Arena 3 Cyber</p>
        </div>
      </div>
    </footer>
  );
}
