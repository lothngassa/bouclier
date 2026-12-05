"use client";

import { useEffect } from "react";

/**
 * Met en valeur la fiche visée par l'ancre (`/regles#BCL-...`, lien d'un constat du rapport).
 * `:target` ne suffit pas : il reste faux après une navigation côté client. L'ancre est donc lue
 * au chargement et à chaque changement, et la fiche reçoit `data-focused`. Seules les fiches de
 * règle (`article`) sont concernées, pas les sections de catégorie (`#iban`, `#sender`...).
 */
export function RuleFocus() {
  useEffect(() => {
    let focused: Element | null = null;
    const apply = () => {
      focused?.removeAttribute("data-focused");
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      focused = target?.tagName === "ARTICLE" ? target : null;
      focused?.setAttribute("data-focused", "");
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => {
      window.removeEventListener("hashchange", apply);
      focused?.removeAttribute("data-focused");
    };
  }, []);
  return null;
}
