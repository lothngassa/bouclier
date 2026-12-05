import { ScreenActions } from "./screen-actions";
import { AnalysesTabs } from "./navigation";
import styles from "./shell.module.css";

/**
 * Ligne haute des écrans de l'application autres que la Vue d'ensemble : onglets de la section
 * à gauche quand elle en a, boutons ronds à droite sur ordinateur. Sur téléphone, le thème est
 * dans l'en-tête : la ligne ne montre que les onglets, et disparaît sans eux.
 */
export function ScreenBar() {
  return (
    <div className={styles.screenBar}>
      <AnalysesTabs />
      <ScreenActions className={styles.screenActions} />
    </div>
  );
}
