import type { Metadata } from "next";
import { Deck } from "@/features/pitch/deck";
import { pitchSlides } from "@/features/pitch/slides";

export const metadata: Metadata = {
  title: "Le pitch de la finale",
  description:
    "Le pitch de Bouclier en huit parties : le problème, la solution, la démo, les preuves et l'équipe. Flèches du clavier ou clic pour avancer.",
};

/** Le pitch de la finale (#79, #83) : les huit parties, photos et rôles de l'équipe compris. */
export default function PitchFinalePage() {
  return <Deck slides={pitchSlides("finale")} />;
}
