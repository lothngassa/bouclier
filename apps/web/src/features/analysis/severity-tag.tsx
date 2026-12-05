import type { Severity } from "@bouclier/core";
import { CheckIcon } from "@/components/ui/icons";
import { SEVERITY_LABEL } from "@/components/ui/severity-badge";
import styles from "./atelier.module.css";

/**
 * Gravité d'un constat : le libellé est toujours écrit, la teinte reprend celle du verdict
 * (critique en rouge, élevé en ambre) ; moyen et faible restent neutres, cerclés.
 */
export function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span className={styles.severity} data-severity={severity}>
      {severity === "pass" && <CheckIcon strokeWidth={2.8} />}
      {SEVERITY_LABEL[severity]}
    </span>
  );
}
