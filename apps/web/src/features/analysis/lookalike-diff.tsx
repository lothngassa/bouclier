import type { Finding } from "@bouclier/core";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { alignStrings } from "./align";
import styles from "./atelier.module.css";
import { inSentence, plural } from "./report-text";

/** Les deux domaines côte à côte, lettre par lettre : l'écart invisible devient évident. */
export function LookalikeDiff({
  reference,
  candidate,
  finding,
}: Readonly<{ reference: string; candidate: string; finding: Finding }>) {
  const pairs = alignStrings(reference, candidate);
  const diffs = pairs.filter((p) => !p.same).length;
  const row = (side: "a" | "b") => {
    const diff = side === "a" ? "reference" : "candidate";
    // Les lettres d'un domaine se répètent : leur rang est leur seule identité stable.
    return pairs.map((p, i) => (
      <span key={i} className={styles.tile} data-diff={p.same ? "no" : diff}>
        {p[side] ?? "∅"}
      </span>
    ));
  };

  return (
    <section className={styles.card} id="preuve-sender" aria-labelledby="lookalike-title">
      <h3 id="lookalike-title" className={styles.h3}>
        Le domaine sosie, à la loupe
      </h3>
      <p className={styles.sub}>
        {plural(diffs, "caractère")} de différence. Invisible à l&apos;œil nu dans une boîte de réception.
      </p>
      <div className={styles.look}>
        <span className={styles.lookLabel}>Vrai fournisseur</span>
        <div className={styles.tiles} role="img" aria-label={reference}>
          {row("a")}
        </div>
        <span className={cn(styles.lookLabel, styles.lookBad)}>Expéditeur</span>
        <div className={styles.tiles} role="img" aria-label={candidate}>
          {row("b")}
        </div>
      </div>
      <p className={styles.foot}>
        <Link href={`/regles#${finding.ruleId}`} className={styles.rule}>
          {finding.ruleId}
        </Link>
        , {inSentence(finding.title)}
      </p>
    </section>
  );
}
