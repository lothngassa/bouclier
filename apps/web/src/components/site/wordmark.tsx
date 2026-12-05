import Link from "next/link";
import { BrandShield } from "@/components/shell/brand-mark";
import styles from "./site.module.css";

/**
 * Logo du site : le bouclier de l'application et « PROOF ENGINE » sous le nom, comme dans le
 * cadre de l'application. Le nom accessible reprend le texte visible (WCAG 2.5.3).
 */
export function Wordmark() {
  return (
    <Link href="/" className={styles.brand} aria-label="Bouclier Proof Engine, accueil">
      <BrandShield className={styles.brandShield} />
      <span className={styles.brandText}>
        <span className={styles.brandName}>Bouclier</span>{" "}
        <span className={styles.brandTag}>PROOF ENGINE</span>
      </span>
    </Link>
  );
}
