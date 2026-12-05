import Link from "next/link";

/** Logotype : un écu tracé d'un seul trait, et le nom en capitales espacées. */
export function Wordmark() {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="Bouclier, accueil">
      <svg viewBox="0 0 24 28" className="h-6 w-auto text-ink" aria-hidden>
        <path
          d="M12 1.5 22 5v8.2c0 6.3-4.2 11.2-10 13.3C6.2 24.4 2 19.5 2 13.2V5L12 1.5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M12 6v16M6.5 12h11" stroke="currentColor" strokeWidth="1.6" className="text-accent" />
      </svg>
      <span className="font-mono text-[13px] font-semibold tracking-[0.28em]">BOUCLIER</span>
    </Link>
  );
}
