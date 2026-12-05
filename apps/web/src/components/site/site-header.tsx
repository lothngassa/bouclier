import Link from "next/link";
import { Wordmark } from "./wordmark";

const NAV = [
  { href: "/analyser", label: "Analyser un paiement" },
  { href: "/domaine", label: "Tester mon domaine" },
  { href: "/regles", label: "Règles" },
  { href: "/urgence", label: "J'ai déjà payé" },
] as const;

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-rule bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Wordmark />
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-7 text-[13.5px] text-ink-2 md:flex"
        >
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-ink">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/analyser"
          className="rounded-full bg-ink px-4 py-1.5 text-[13px] font-medium text-sheet transition hover:bg-ink-2"
        >
          Vérifier un RIB
        </Link>
      </div>
    </header>
  );
}
