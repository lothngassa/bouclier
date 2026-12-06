import type { Metadata } from "next";
import { Deck } from "@/features/pitch/deck";
import { pitchSlides } from "@/features/pitch/slides";

export const metadata: Metadata = {
  title: "Le pitch",
  description:
    "Le pitch de Bouclier : le problème, la solution et la démo. Flèches du clavier ou clic pour avancer.",
};

/**
 * Le support déposé pour les battles (#83) : problème, solution, démo, puis « Merci ». La version
 * de la finale, avec l'équipe, est sur /pitch/finale.
 */
export default function PitchPage() {
  return <Deck slides={pitchSlides("battle")} />;
}
