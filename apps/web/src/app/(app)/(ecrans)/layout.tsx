import { ScreenBar } from "@/components/shell/screen-bar";
import styles from "@/components/shell/shell.module.css";

/** Écrans de l'application autres que la Vue d'ensemble : ligne haute et marges communes. */
export default function ScreensLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ScreenBar />
      <div className={styles.screen}>{children}</div>
    </>
  );
}
