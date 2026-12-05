import Link from "next/link";
import { SearchIcon } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import styles from "./shell.module.css";

/**
 * Boutons ronds du haut des écrans sur ordinateur : la recherche mène aux Analyses, le second
 * bascule entre les thèmes clair et sombre (l'emplacement de la cloche des maquettes).
 */
export function ScreenActions({ className }: { className?: string }) {
  return (
    <div className={cn(styles.actions, className)}>
      <Link href="/analyser" className={styles.round} aria-label="Analyser une demande">
        <SearchIcon className={styles.roundIcon} />
      </Link>
      <ThemeToggle className={styles.round} iconClassName={styles.roundIcon} />
    </div>
  );
}
