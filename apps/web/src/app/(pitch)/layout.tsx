import styles from "@/features/pitch/pitch.module.css";

/**
 * Le pitch (/pitch) : plein écran, sans l'en-tête ni le pied du site, toujours en thème clair :
 * fond blanc uni, le plus lisible au vidéoprojecteur (choix de Loth, #81). Le thème se force sur le
 * bloc : les variables suivent la cascade.
 */
export default function PitchLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="contenu" data-theme="light" className={styles.root}>
      {children}
    </main>
  );
}
