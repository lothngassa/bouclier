import styles from "@/features/pitch/pitch.module.css";

/**
 * Le pitch (/pitch) : plein écran, sans l'en-tête ni le pied du site, toujours en thème sombre
 * pour le vidéoprojecteur. Le thème se force sur le bloc : les variables suivent la cascade.
 */
export default function PitchLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="contenu" data-theme="dark" className={styles.root}>
      {children}
    </main>
  );
}
