import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import styles from "./site.module.css";
import { Wordmark } from "./wordmark";

const NAV = [
  { href: "/analyser", label: "Analyser un paiement" },
  { href: "/domaine", label: "Tester mon domaine" },
  { href: "/regles", label: "Règles" },
  { href: "/urgence", label: "J'ai déjà payé" },
] as const;

/**
 * En-tête du site. Les quatre liens n'apparaissent qu'à partir de 1 024 px, où ils tiennent sur
 * une ligne : en dessous, l'en-tête débordait (recette de #11, 770 px de contenu à 768).
 */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={`${styles.wrap} ${styles.headerRow}`}>
        <Wordmark />
        <nav aria-label="Navigation principale" className={styles.nav}>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.actions}>
          <ThemeToggle className={styles.round} iconClassName={styles.roundIcon} />
          <Link href="/analyser" className={styles.cta}>
            Vérifier un RIB
          </Link>
        </div>
      </div>
    </header>
  );
}
