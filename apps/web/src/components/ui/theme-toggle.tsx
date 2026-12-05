"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, isThemeName } from "@/design/theme";
import type { ThemeName } from "@/design/tokens";

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const currentTheme = (): ThemeName | null => {
  const theme = document.documentElement.dataset.theme;
  return isThemeName(theme) ? theme : null;
};

function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Navigation privée stricte : le thème change quand même pour cette page.
  }
}

const ROUND =
  "inline-flex size-11 items-center justify-center rounded-full border border-line bg-card text-fg transition-colors duration-200 ease-standard hover:bg-card-2";

/**
 * Bouton clair / sombre. Il prend la place de la cloche des maquettes : rond sur ordinateur,
 * simple icône sur téléphone. `className` remplace le style rond par défaut.
 */
export function ThemeToggle({
  className = ROUND,
  iconClassName = "size-5",
}: {
  className?: string;
  iconClassName?: string;
}) {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => null);
  const next: ThemeName = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => applyTheme(next)}
      aria-label={next === "dark" ? "Passer en mode sombre" : "Passer en mode clair"}
      title={next === "dark" ? "Mode sombre" : "Mode clair"}
      className={className}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={iconClassName}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  );
}
