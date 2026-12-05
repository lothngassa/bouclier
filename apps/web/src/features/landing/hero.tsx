import { type Category, ruleCatalog } from "@bouclier/core";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon, LayersIcon, SearchIcon } from "@/components/ui/icons";
import styles from "./hero.module.css";
import { EyeIcon, NoStorageIcon, ShieldCheckIcon, WindowIcon, ZapIcon } from "./icons";
import page from "./landing.module.css";
import { Specimen } from "./specimen";

/** Nom court de chaque lecture : le compilateur exige une entrée par catégorie du moteur. */
const READING: Record<Category, string> = {
  iban: "compte",
  sender: "expéditeur",
  domain: "domaine",
  message: "message",
};

export function Hero() {
  const rules = ruleCatalog();
  const readings = [...new Set(rules.map((rule) => rule.category))];

  return (
    <section className={styles.hero}>
      <div className={`${page.wrap} ${styles.grid}`}>
        <div className={styles.copy}>
          <p className={page.kicker}>Pare-feu des virements pour PME</p>
          <h1 className={styles.h1}>
            Un second regard sur chaque RIB, <span className={styles.accent}>avant le virement.</span>
          </h1>
          <span className={styles.rule} aria-hidden="true" />
          <p className={styles.lead}>
            Collez l&apos;email qui demande le paiement. Bouclier vérifie l&apos;expéditeur, le domaine, le
            compte bancaire et le message, puis rend un verdict clair et expliqué, en quelques secondes.
          </p>
          <ul className={styles.facts}>
            <li>
              <ZapIcon />
              <span>
                <Link href="/regles">{rules.length} règles de détection</Link>
              </span>
            </li>
            <li>
              <LayersIcon />
              <span>
                {readings.length} lectures ({readings.map((category) => READING[category]).join(", ")})
              </span>
            </li>
            <li>
              <ShieldCheckIcon />
              <span>1 verdict clair et justifié</span>
            </li>
          </ul>
          <div className={styles.ctas}>
            <Link href="/analyser" className={`${page.btn} ${page.btnPrimary} ${styles.ctaMain}`}>
              <SearchIcon strokeWidth={2} />
              Analyser une demande
            </Link>
            <Link href="/domaine" className={page.linkArrow}>
              Mon domaine est-il usurpable ?
              <ArrowRightIcon strokeWidth={2} />
            </Link>
          </div>
        </div>

        <Suspense fallback={<div className={styles.fallback} />}>
          <Specimen />
        </Suspense>
      </div>
    </section>
  );
}

const PLEDGES = [
  { title: "Sans installation", text: "un navigateur suffit", Glyph: WindowIcon },
  { title: "Sans conservation", text: "rien n'est stocké", Glyph: NoStorageIcon },
  { title: "Vérifications passives", text: "données publiques", Glyph: EyeIcon },
] as const;

/** Les trois engagements, en bande sous le héros. */
export function Pledges() {
  return (
    <ul className={styles.pledges}>
      {PLEDGES.map(({ title, text, Glyph }) => (
        <li key={title}>
          <Glyph />
          <span>
            <span className={styles.pledgeTitle}>{title}</span>
            <span className={styles.pledgeText}>{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
