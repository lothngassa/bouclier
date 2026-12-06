import Link from "next/link";
import { ENGINE_VERSION } from "@bouclier/core";
import styles from "./site.module.css";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerGrid}`}>
        <div>
          <Wordmark />
          <p className={styles.footerNote}>
            Vérifications passives sur des informations publiques. Aucune donnée conservée. Moteur v
            {ENGINE_VERSION}.
          </p>
        </div>
        <div>
          <p className={styles.footerTitle}>Produit</p>
          <ul className={styles.footerLinks}>
            <li>
              <Link href="/analyser">Analyser un paiement</Link>
            </li>
            <li>
              <Link href="/domaine">Tester mon domaine</Link>
            </li>
            <li>
              <Link href="/regles">Catalogue des règles</Link>
            </li>
            <li>
              <Link href="/urgence">J&apos;ai déjà payé</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className={styles.footerTitle}>Développeurs</p>
          <ul className={styles.footerLinks}>
            <li>
              <a href="/api/v1/rules">API : /api/v1/rules</a>
            </li>
            <li>
              <a href="https://github.com/lothngassa/bouclier">Code source</a>
            </li>
            <li>
              <Link href="/pitch">Le pitch</Link>
            </li>
            <li className={styles.footerMuted}>Vibe Coding Arena II, Arena 3 Cyber</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
