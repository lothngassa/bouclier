import type { IbanInfo } from "@bouclier/core";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import styles from "./atelier.module.css";
import { ibanComparison } from "./report-text";

/** Le compte payé d'habitude face à celui de l'email : pays, banque, IBAN masqué. */
export function IbanCompare({ reference, requested }: Readonly<{ reference: string; requested: IbanInfo }>) {
  const rows = ibanComparison(reference, requested);
  const changed = rows.some((r) => r.changed);

  return (
    <section className={styles.card} id="preuve-iban" aria-labelledby="iban-title">
      <h3 id="iban-title" className={styles.h3}>
        {changed ? "Le RIB a changé" : "Le RIB est celui d'habitude"}
      </h3>
      <p className={styles.sub}>
        Le compte payé d&apos;habitude, face à celui demandé dans l&apos;email. Numéros masqués.
      </p>
      <div className={styles.iban} role="table" aria-label="Compte bancaire, avant et après">
        <div className={styles.ibanRow} role="row">
          <span className={styles.ibanCorner} role="columnheader" />
          <span className={styles.ibanHead} role="columnheader">
            Payé d&apos;habitude
          </span>
          <span aria-hidden="true" />
          <span className={styles.ibanHead} role="columnheader">
            Demandé dans l&apos;email
          </span>
        </div>
        {rows.map((r) => (
          <div key={r.label} className={styles.ibanRow} role="row">
            <span className={styles.ibanLabel} role="rowheader">
              {r.label}
            </span>
            <span className={cn(styles.ibanValue, r.mono && styles.mono)} role="cell">
              {r.before}
            </span>
            <span className={styles.ibanArrow} aria-hidden="true">
              <ArrowRightIcon />
            </span>
            <span
              className={cn(styles.ibanValue, r.mono && styles.mono)}
              role="cell"
              data-changed={r.changed}
            >
              {r.after}
              {r.changed ? (
                <span className={styles.changed}>changé</span>
              ) : (
                <span className={styles.same}>
                  <CheckIcon strokeWidth={2.8} />
                  identique
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
      <p className={styles.foot}>
        {changed
          ? "Un changement de RIB se confirme toujours par téléphone, au numéro de votre fichier."
          : "Même compte que d'habitude."}
      </p>
    </section>
  );
}
