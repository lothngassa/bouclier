import type { ThemeName } from "./tokens.ts";

/** Clé du choix de thème dans le navigateur. Absente : on suit le réglage de l'appareil. */
export const THEME_STORAGE_KEY = "bouclier-theme";

export function isThemeName(value: unknown): value is ThemeName {
  return value === "light" || value === "dark";
}

/**
 * Script exécuté dans <head> avant le premier affichage : pose data-theme sur la racine pour
 * qu'aucun flash de l'autre thème n'apparaisse. Tant que la personne n'a rien choisi, il suit
 * aussi les changements du réglage de l'appareil.
 */
export const THEME_INIT_SCRIPT = `(() => {
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const stored = () => {
    try {
      const value = localStorage.getItem("${THEME_STORAGE_KEY}");
      return value === "light" || value === "dark" ? value : null;
    } catch {
      return null;
    }
  };
  root.dataset.theme = stored() ?? (media.matches ? "dark" : "light");
  media.addEventListener("change", (event) => {
    if (!stored()) root.dataset.theme = event.matches ? "dark" : "light";
  });
})();`;
