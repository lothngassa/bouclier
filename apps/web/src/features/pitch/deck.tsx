"use client";

import { type MouseEvent, type ReactNode, useCallback, useEffect, useSyncExternalStore } from "react";
import { ChevronRightIcon } from "@/components/ui/icons";
import styles from "./pitch.module.css";

export interface DeckSlide {
  readonly title: string;
  readonly node: ReactNode;
}

/*
 * Le numéro de la diapositive vit dans l'URL (#3) : un rechargement reste sur la diapositive. Le
 * hash est lu comme une source externe ; replaceState ne déclenche pas hashchange, d'où l'appel
 * direct des abonnés.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("hashchange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", listener);
  };
}

const readHash = () => window.location.hash;
const serverHash = () => "";

function indexFrom(hash: string, count: number) {
  const n = Number.parseInt(hash.replace(/^#/, ""), 10);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, count) - 1 : 0;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Éléments où le clavier et le clic gardent leur rôle habituel. */
const INTERACTIVE = "a, button, input, textarea, select, [contenteditable]";

/**
 * Le pitch plein écran : une diapositive visible à la fois, au format 16:9. Flèches, espace,
 * Page précédente et Page suivante, Début et Fin ; un clic ou une touche hors lien avance.
 */
export function Deck({ slides }: { slides: readonly DeckSlide[] }) {
  const count = slides.length;
  const index = indexFrom(useSyncExternalStore(subscribe, readHash, serverHash), count);

  const go = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(count - 1, target));
      if (window.location.hash === `#${next + 1}`) return;
      // Le focus était dans la diapositive qui se cache : il passe au titre de la suivante.
      const focusInSlide = document.activeElement?.closest("[data-slide]") != null;
      window.history.replaceState(null, "", `#${next + 1}`);
      for (const listener of listeners) listener();
      if (focusInSlide) requestAnimationFrame(() => document.getElementById(`diapo-${next + 1}`)?.focus());
    },
    [count],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      const current = indexFrom(window.location.hash, count);
      let next: number;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
          next = current + 1;
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          next = current - 1;
          break;
        case " ":
          // Sur un lien ou un bouton, l'espace garde son rôle.
          if (target?.closest(INTERACTIVE)) return;
          next = event.shiftKey ? current - 1 : current + 1;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = count - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      go(next);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, go]);

  function onStageClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
    if (window.getSelection()?.toString()) return;
    go(index + 1);
  }

  return (
    <>
      <h1 className="sr-only">Bouclier, le pitch</h1>
      {/* Le clic avance ; le clavier a ses propres touches, écoutées sur toute la page. */}
      <div className={styles.stage} onClick={onStageClick}>
        {slides.map((slide, i) => (
          <div key={slide.title} className={styles.slot} data-slide={i + 1} hidden={i !== index}>
            {slide.node}
          </div>
        ))}

        <nav aria-label="Diapositives" className={styles.controls}>
          <button
            type="button"
            className={`${styles.control} ${styles.controlPrev}`}
            aria-label="Diapositive précédente"
            aria-disabled={index === 0}
            onClick={() => go(index - 1)}
          >
            <ChevronRightIcon />
          </button>
          <p className={styles.counter} aria-live="polite" aria-atomic="true">
            <span aria-hidden="true">
              {pad(index + 1)} / {pad(count)}
            </span>
            <span className="sr-only">
              Diapositive {index + 1} sur {count} : {slides[index]?.title}
            </span>
          </p>
          <button
            type="button"
            className={styles.control}
            aria-label="Diapositive suivante"
            aria-disabled={index === count - 1}
            onClick={() => go(index + 1)}
          >
            <ChevronRightIcon />
          </button>
        </nav>
      </div>
    </>
  );
}
