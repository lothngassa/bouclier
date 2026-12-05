import Link from "next/link";
import type { ReactNode } from "react";
import { SirenIcon } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BrandMark } from "./brand-mark";
import { SideNav, TabBar } from "./navigation";
import styles from "./shell.module.css";

/**
 * Cadre de l'application : barre latérale sur ordinateur, en-tête et barre d'onglets sur
 * téléphone (maquettes de référence). Les pages existantes du site gardent leur propre cadre.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.app}>
      <div className={styles.frame}>
        <aside className={styles.sidebar}>
          <BrandMark />
          <SideNav />
          <span className={styles.sideWave} aria-hidden="true" />
          <div className={styles.sideFoot}>
            <Link href="/urgence" className={styles.urgent}>
              <SirenIcon />
              J’ai déjà payé
            </Link>
          </div>
        </aside>

        <header className={styles.mobileHeader}>
          <BrandMark />
          <ThemeToggle className={styles.mobileToggle} iconClassName={styles.mobileToggleIcon} />
        </header>

        <main id="contenu" className={styles.main}>
          {children}
        </main>

        <TabBar />
      </div>
    </div>
  );
}
