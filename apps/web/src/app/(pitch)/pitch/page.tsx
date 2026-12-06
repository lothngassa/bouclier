import type { Metadata } from "next";
import { Deck } from "@/features/pitch/deck";
import { pitchSlides } from "@/features/pitch/slides";

export const metadata: Metadata = {
  title: "Le pitch",
  description:
    "Le pitch de Bouclier en huit parties : le problème, la solution, la démo, les preuves et l'équipe. Flèches du clavier ou clic pour avancer.",
};

/** Le pitch de la finale (#79), ouvert depuis l'URL sur l'ordinateur des organisateurs. */
export default function PitchPage() {
  return <Deck slides={pitchSlides()} />;
}
