/**
 * L'équipe de Bouclier, une seule liste pour l'accueil et le pitch (/pitch). Un rôle s'ajoute ou
 * se change ici en une ligne ; sans rôle, aucun texte de rôle ne s'affiche.
 */

export interface TeamMember {
  readonly name: string;
  /** Photo dans public/equipe : JPEG de 480 px de large, sans métadonnées. */
  readonly photo: string;
  readonly role?: string;
  /**
   * Cadrage dans le rond : position de l'image (object-position), point du visage dans le rond et
   * agrandissement autour de ce point, pour un portrait en buste.
   */
  readonly framing: { readonly position: string; readonly face: string; readonly zoom: number };
  /** Profil public, affiché seulement quand il est renseigné. */
  readonly github?: string;
}

export const TEAM: readonly TeamMember[] = [
  {
    name: "Fom Ramcy",
    photo: "/equipe/fom-ramcy.jpg",
    role: "Front-end",
    framing: { position: "50% 62%", face: "50% 35%", zoom: 1.5 },
  },
  {
    name: "Manuella Betehe",
    photo: "/equipe/manuella-betehe.jpg",
    role: "Design system",
    framing: { position: "50% 22%", face: "55% 31%", zoom: 1.4 },
  },
  {
    name: "Loth Ngassa",
    photo: "/equipe/loth-ngassa.jpg",
    role: "Back-end",
    framing: { position: "50% 8%", face: "62% 32%", zoom: 1.6 },
    github: "https://github.com/lothngassa",
  },
];
