import { AI_RISK_CAP, type Category, ruleCatalog, THRESHOLDS } from "@bouclier/core";
import Link from "next/link";
import { BankIcon, GlobeIcon, MessageIcon, SenderIcon } from "@/components/ui/icons";
import styles from "./how-it-reads.module.css";
import { CodeIcon } from "./icons";
import page from "./landing.module.css";

const STEPS: readonly { category: Category; title: string; text: string; Glyph: typeof BankIcon }[] = [
  {
    category: "iban",
    title: "Le compte bancaire",
    text: "Clé de contrôle, pays, banque, et surtout : est-ce le RIB que vous payez d'habitude ?",
    Glyph: BankIcon,
  },
  {
    category: "sender",
    title: "L'expéditeur",
    text: "Adresse sosie lettre par lettre, messagerie gratuite, réponses détournées, authentification.",
    Glyph: SenderIcon,
  },
  {
    category: "domain",
    title: "Le domaine",
    text: "Date de création dans le registre, protections SPF et DMARC, existence réelle.",
    Glyph: GlobeIcon,
  },
  {
    category: "message",
    title: "Le message",
    text: "Urgence, confidentialité, « ne m'appelez pas » : les leviers du fraudeur, cités mot pour mot.",
    Glyph: MessageIcon,
  },
];

/** Le plafond de l'IA et le seuil stop, dans le code source publié. */
const SCORING_SOURCE = "https://github.com/lothngassa/bouclier/blob/main/packages/core/src/engine/scoring.ts";

/**
 * Le principe du moteur en une figure : les règles décident, l'IA explique.
 * La part de l'IA est bornée, et la figure le montre à l'échelle, valeurs lues dans le moteur.
 */
export function HowItReads() {
  const rules = ruleCatalog();
  const count = (c: Category) => rules.filter((r) => r.category === c).length;
  const aiMax = AI_RISK_CAP * 100;
  const stop = THRESHOLDS.stop;

  return (
    <section aria-labelledby="lecture" className={`${page.section} ${styles.reads}`}>
      <div>
        <p className={page.kicker}>Comment Bouclier lit une demande</p>
        <h2 id="lecture" className={page.title}>
          Quatre lectures, un verdict, chaque raison citée.
        </h2>
        <ol className={styles.list}>
          {STEPS.map(({ category, title, text, Glyph }) => (
            <li key={category}>
              <span className={styles.icon} aria-hidden="true">
                <Glyph />
              </span>
              <span>
                <span className={styles.readTitle}>{title}</span>
                <span className={styles.readText}>{text}</span>
              </span>
              <Link href={`/regles#${category}`} className={styles.count}>
                {count(category)} règles<span className="sr-only"> : {title.toLowerCase()}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>

      <figure className={styles.ai}>
        <p className={page.kicker}>Principe de conception</p>
        <h3 className={styles.aiTitle}>L&apos;IA explique. Elle ne décide pas.</h3>
        <div
          className={styles.lanes}
          role="img"
          aria-label={`Échelle de l'indice de risque de 0 à 100. Les règles peuvent porter l'indice jusqu'à 100, l'IA seule au plus jusqu'à ${aiMax}, sous le seuil stop fixé à ${stop}.`}
        >
          {[
            { label: "Règles déterministes", max: 100, className: styles.rules },
            { label: "Signaux de l'IA seule", max: aiMax, className: styles.aiOnly },
          ].map((lane) => (
            <div key={lane.label}>
              <div className={styles.laneTop}>
                <span className={styles.laneName}>{lane.label}</span>
                <span>jusqu&apos;à {lane.max}</span>
              </div>
              <div className={styles.track}>
                <span className={`${styles.fill} ${lane.className}`} style={{ width: `${lane.max}%` }} />
                <span className={styles.threshold} style={{ left: `${stop}%` }} />
              </div>
            </div>
          ))}
          <p className={styles.stopLabel}>
            <span style={{ left: `${stop}%` }}>seuil stop {stop}</span>
          </p>
        </div>
        <figcaption className={styles.note}>
          <p>
            Les signaux de l&apos;IA sont plafonnés à {aiMax} points : seule, elle ne peut jamais bloquer un
            paiement, ni faire baisser un risque détecté par les règles. Les consignes cachées dans un email
            sont traitées comme des données, jamais comme des ordres.
          </p>
          <a href={SCORING_SOURCE} target="_blank" rel="noopener noreferrer" className={styles.code}>
            <CodeIcon />
            Voir le calcul dans le code source
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
        </figcaption>
      </figure>
    </section>
  );
}
