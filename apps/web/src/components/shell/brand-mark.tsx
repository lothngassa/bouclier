import Link from "next/link";
import { useId } from "react";
import styles from "./shell.module.css";

/** Bouclier au trait, dégradé du bleu lumineux au bleu de marque, comme sur les maquettes. */
export function BrandShield({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      viewBox="2.5 1.3 53 61.8"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-stroke`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="var(--ring-from)" />
          <stop offset="0.55" stopColor="var(--brand-strong)" />
          <stop offset="1" stopColor="var(--brand-primary)" />
        </linearGradient>
      </defs>
      <path
        d="M29 4.5 7.5 11.6a2.6 2.6 0 0 0-1.8 2.5v15.6c0 14.6 9.6 25.6 22.3 30.1a3 3 0 0 0 2 0C42.7 55.3 52.3 44.3 52.3 29.7V14.1a2.6 2.6 0 0 0-1.8-2.5Z"
        fill="none"
        stroke={`url(#${id}-stroke)`}
        strokeWidth="6.4"
        strokeLinejoin="round"
      />
      <path
        d="M29 10.6v43.6"
        stroke={`url(#${id}-stroke)`}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}

export function BrandMark() {
  return (
    <Link href="/" className={styles.brand} aria-label="Bouclier Proof Engine, accueil du site">
      <BrandShield className={styles.brandShield} />
      <span className={styles.brandText}>
        <span className={styles.brandName}>Bouclier</span>{" "}
        <span className={styles.brandTag}>PROOF ENGINE</span>
      </span>
    </Link>
  );
}
