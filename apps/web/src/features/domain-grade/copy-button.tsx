"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { CopyIcon, CursorTextIcon } from "./icons";

type CopyState = "idle" | "copied" | "selected";

/** Sélectionne le texte d'un élément, pour une copie au clavier quand le presse-papiers est refusé. */
function selectContents(id: string | undefined): void {
  const element = id ? document.getElementById(id) : null;
  const selection = window.getSelection();
  if (!element || !selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * Bouton de copie utilisable au clavier : nom accessible explicite, résultat annoncé par la
 * zone polie de l'écran. Si le navigateur refuse le presse-papiers (contexte non sécurisé,
 * permission), le texte est sélectionné et l'écran indique Ctrl+C.
 */
export function CopyButton({
  text,
  label,
  selectId,
  className,
  onAnnounce,
  children = "Copier",
}: {
  readonly text: string;
  readonly label: string;
  readonly selectId?: string;
  readonly className?: string;
  readonly onAnnounce: (message: string) => void;
  readonly children?: ReactNode;
}) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    let next: CopyState;
    try {
      await navigator.clipboard.writeText(text);
      next = "copied";
      onAnnounce("Copié dans le presse-papiers.");
    } catch {
      selectContents(selectId);
      next = "selected";
      onAnnounce("Le navigateur bloque la copie : le texte est sélectionné, copiez-le avec Ctrl+C.");
    }
    setState(next);
    timer.current = setTimeout(() => setState("idle"), next === "copied" ? 2000 : 6000);
  }

  const Glyph = state === "copied" ? CheckIcon : state === "selected" ? CursorTextIcon : CopyIcon;
  return (
    <button
      type="button"
      aria-label={label}
      data-state={state}
      className={className}
      onClick={() => void copy()}
    >
      <Glyph strokeWidth={state === "copied" ? 2.4 : 1.8} />
      {state === "copied" ? "Copié" : state === "selected" ? "Ctrl+C" : children}
    </button>
  );
}
