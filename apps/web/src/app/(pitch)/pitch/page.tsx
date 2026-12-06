import type { Metadata } from "next";
import { Deck } from "@/features/pitch/deck";
import { pitchSlides } from "@/features/pitch/slides";

export const metadata: Metadata = {
  title: "Le pitch",
  description:
    "Le pitch de Bouclier en huit parties : le problème, la solution, la démo, les preuves et l'équipe. Flèches du clavier ou clic pour avancer.",
};

/**
 * Le lien déposé à 15 h montre la version de la finale depuis la qualification (#85) : les huit
 * parties, équipe comprise. /pitch/finale reste en place.
 */
export default function PitchPage() {
  return <Deck slides={pitchSlides("finale")} />;
}
