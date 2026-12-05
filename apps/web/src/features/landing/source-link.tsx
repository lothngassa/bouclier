import { SOURCES, type SourceId } from "@/content/sources";
import { ExternalIcon } from "./icons";
import styles from "./landing.module.css";

/**
 * « Source : Banque de France ↗ » : l'éditeur en clair, cliquable, le titre et la date au survol.
 * Chaque chiffre de la page renvoie ainsi à sa source (critère du ticket #13).
 */
export function SourceLink({ id, className }: { id: SourceId; className?: string }) {
  const source = SOURCES[id];
  return (
    <span className={className ? `${styles.source} ${className}` : styles.source}>
      Source&nbsp;:
      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        title={`${source.publisher}, ${source.title} (${source.date})`}
      >
        {source.publisher}
        <ExternalIcon />
        <span className="sr-only"> (nouvel onglet)</span>
      </a>
    </span>
  );
}
