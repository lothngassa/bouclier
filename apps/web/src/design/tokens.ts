/**
 * Miroir typé des couleurs déclarées dans src/styles/globals.css.
 *
 * Chaque valeur est mesurée sur les pixels des quatre maquettes de référence (dossier
 * « DESIGN SYSTEM FINAL ») : couleur dominante de la zone pour un fond, pixels les plus
 * éloignés du fond pour un texte. `source` dit où. Le test des jetons vérifie que ce fichier
 * et la feuille de style ne divergent jamais.
 */

export type ThemeName = "light" | "dark";

export const THEMES: readonly ThemeName[] = ["light", "dark"];

export type TokenGroup = "surface" | "line" | "text" | "brand" | "effect" | "verdict";

export interface ThemedToken {
  readonly name: string;
  readonly group: TokenGroup;
  readonly role: string;
  readonly light: string;
  readonly dark: string;
  readonly source: string;
}

export interface ConstantToken {
  readonly name: string;
  readonly role: string;
  readonly value: string;
}

/** Bleu de marque : identique dans les deux thèmes. */
export const BRAND_CONSTANTS: readonly ConstantToken[] = [
  { name: "brand-primary", role: "Boutons, navigation active, logo", value: "#0866ff" },
  { name: "brand-hover", role: "Survol d'un bouton principal", value: "#075be6" },
  { name: "brand-active", role: "État pressé", value: "#064fcc" },
  { name: "brand-light", role: "Dégradés, accents lumineux", value: "#3d8bff" },
  { name: "brand-highlight", role: "Reflets, points de lumière", value: "#76b5ff" },
];

const PC = "PC";
const TEL = "téléphone";

export const COLOR_TOKENS: readonly ThemedToken[] = [
  // Surfaces
  {
    name: "bg-primary",
    group: "surface",
    role: "Fond général",
    light: "#f6f9fd",
    dark: "#010613",
    source: `${PC}, fond derrière le titre et entre les blocs`,
  },
  {
    name: "bg-sidebar",
    group: "surface",
    role: "Barre latérale",
    light: "#f9fbfe",
    dark: "#01091c",
    source: `${PC}, barre latérale hors halo`,
  },
  {
    name: "bg-card",
    group: "surface",
    role: "Cartes et panneaux",
    light: "#fbfcfe",
    dark: "#080f1f",
    source: `${PC}, carte « Demandes récentes » et carte du graphique`,
  },
  {
    name: "bg-secondary",
    group: "surface",
    role: "Zones imbriquées, survol",
    light: "#f0f5fd",
    dark: "#0f1830",
    source: "absent des maquettes, dérivé du document de passation",
  },
  {
    name: "bg-band-from",
    group: "surface",
    role: "Bandeau des indicateurs, début",
    light: "#ebf4fe",
    dark: "#011e4c",
    source: `${PC}, bandeau des trois chiffres, côté gauche`,
  },
  {
    name: "bg-band-to",
    group: "surface",
    role: "Bandeau des indicateurs, fin",
    light: "#e7f1fd",
    dark: "#080f1f",
    source: `${PC}, bandeau des trois chiffres, côté droit`,
  },
  // Lignes
  {
    name: "border-primary",
    group: "line",
    role: "Contours des cartes",
    light: "#e2e9f6",
    dark: "#222e46",
    source: `${PC}, bord haut des cartes`,
  },
  {
    name: "border-subtle",
    group: "line",
    role: "Séparateurs de lignes",
    light: "#dde5f4",
    dark: "#151f31",
    source: `${PC}, séparateurs du tableau`,
  },
  {
    name: "border-band",
    group: "line",
    role: "Contour du bandeau des indicateurs",
    light: "#cadefb",
    dark: "#2b3d57",
    source: `${PC}, bord haut du bandeau`,
  },
  {
    name: "border-strong",
    group: "line",
    role: "Séparateur vertical du verdict",
    light: "#afc0de",
    dark: "#1f2b3e",
    source: `${PC}, trait entre l'anneau et le verdict`,
  },
  // Textes
  {
    name: "text-primary",
    group: "text",
    role: "Titres et données",
    light: "#00020f",
    dark: "#ffffff",
    source: `${PC}, « Vue d'ensemble », « Ne payez pas. »`,
  },
  {
    name: "text-secondary",
    group: "text",
    role: "Descriptions et libellés",
    light: "#2a3c5e",
    dark: "#c7d7ef",
    source: `${PC}, sous-titre et « 11 constats »`,
  },
  {
    name: "text-muted",
    group: "text",
    role: "Métadonnées et aide",
    light: "#606e84",
    dark: "#7f8a9e",
    source: "absent des maquettes : teinte du document, assombrie (clair) ou éclaircie (sombre) jusqu'à AA",
  },
  {
    name: "text-nav",
    group: "text",
    role: "Libellés de navigation",
    light: "#00020f",
    dark: "#dcebf9",
    source: `${PC}, « Analyses », « Règles » dans la barre latérale`,
  },
  {
    name: "text-on-brand",
    group: "text",
    role: "Texte sur bleu",
    light: "#ffffff",
    dark: "#ffffff",
    source: `${TEL}, « Voir le rapport »`,
  },
  // Marque, selon le thème
  {
    name: "brand-ink",
    group: "brand",
    role: "Liens, onglet actif",
    light: "#0040f6",
    dark: "#03a4ff",
    source: `${PC} « Voir tout », ${TEL} « Accueil »`,
  },
  {
    name: "brand-strong",
    group: "brand",
    role: "Grands chiffres, logo, courbe",
    light: "#0050f5",
    dark: "#0588ff",
    source: `${PC}, chiffre « 3 », bouclier du logo, courbe`,
  },
  {
    name: "nav-active-from",
    group: "brand",
    role: "Navigation active, début du dégradé",
    light: "#258efe",
    dark: "#0039bb",
    source: `${PC}, pastille « Vue d'ensemble », reflet du coin haut gauche`,
  },
  {
    name: "nav-active-to",
    group: "brand",
    role: "Navigation active, fin du dégradé",
    light: "#0063fd",
    dark: "#002261",
    source: `${PC}, pastille « Vue d'ensemble », côté droit`,
  },
  {
    name: "button-from",
    group: "brand",
    role: "Bouton principal, début",
    light: "#006afe",
    dark: "#0052f4",
    source: `${TEL}, « Voir le rapport », côté gauche`,
  },
  {
    name: "button-to",
    group: "brand",
    role: "Bouton principal, fin",
    light: "#006bfe",
    dark: "#0173fd",
    source: `${TEL}, « Voir le rapport », côté droit`,
  },
  {
    name: "ring-from",
    group: "effect",
    role: "Anneau de score, reflet",
    light: "#4ab6fd",
    dark: "#03acfe",
    source: `${PC}, haut de l'anneau`,
  },
  {
    name: "ring-to",
    group: "effect",
    role: "Anneau de score, bleu",
    light: "#026bfd",
    dark: "#015afd",
    source: `${PC}, droite de l'anneau`,
  },
  {
    name: "ring-track",
    group: "effect",
    role: "Anneau de score, piste",
    light: "#c4ddfd",
    dark: "#000e3b",
    source: `${PC}, bas de l'anneau, partie vide`,
  },
  // Verdicts
  {
    name: "verdict-stop",
    group: "verdict",
    role: "STOP, icône pleine",
    light: "#e31c2d",
    dark: "#fd433b",
    source: `${PC}, bouclier du badge STOP`,
  },
  {
    name: "verdict-stop-ink",
    group: "verdict",
    role: "STOP, texte sur fond de page",
    light: "#c20007",
    dark: "#fb4f47",
    source: `${PC} clair, texte du grand badge ; ${TEL} sombre, « ! »`,
  },
  {
    name: "verdict-stop-bg",
    group: "verdict",
    role: "STOP, fond de pastille",
    light: "#fddfe2",
    dark: "#70161f",
    source: `${PC}, pastille du tableau et grand badge`,
  },
  {
    name: "verdict-stop-fg",
    group: "verdict",
    role: "STOP, texte de pastille",
    light: "#be0003",
    dark: "#ffffff",
    source: `${PC}, « STOP » dans le tableau`,
  },
  {
    name: "verdict-verify",
    group: "verdict",
    role: "À vérifier, icône pleine",
    light: "#bf7a15",
    dark: "#e9a23b",
    source: "absent des maquettes : ambre du document, assombri jusqu'à 3:1 (clair)",
  },
  {
    name: "verdict-verify-ink",
    group: "verdict",
    role: "À vérifier, texte sur fond de page",
    light: "#9a5b00",
    dark: "#e9a23b",
    source: "absent des maquettes : ambre assombri jusqu'à AA (clair), ambre du document (sombre)",
  },
  {
    name: "verdict-verify-bg",
    group: "verdict",
    role: "À vérifier, fond de pastille",
    light: "#fee6cc",
    dark: "#824c01",
    source: `${PC}, pastille « À vérifier »`,
  },
  {
    name: "verdict-verify-fg",
    group: "verdict",
    role: "À vérifier, texte de pastille",
    light: "#460e00",
    dark: "#ffffff",
    source: `${PC}, « À vérifier »`,
  },
  {
    name: "verdict-clear",
    group: "verdict",
    role: "Aucun signal, icône pleine",
    light: "#0b8f37",
    dark: "#1ff2bc",
    source: `${TEL}, coche « Compte bancaire »`,
  },
  {
    name: "verdict-clear-ink",
    group: "verdict",
    role: "Aucun signal, texte sur fond de page",
    light: "#087a3b",
    dark: "#1ff2bc",
    source: "vert de la coche, assombri jusqu'à AA (clair)",
  },
  {
    name: "verdict-clear-bg",
    group: "verdict",
    role: "Aucun signal, fond de pastille",
    light: "#c5f1e1",
    dark: "#013b31",
    source: `${PC}, pastille verte du tableau`,
  },
  {
    name: "verdict-clear-fg",
    group: "verdict",
    role: "Aucun signal, texte de pastille",
    light: "#003812",
    dark: "#ffffff",
    source: `${PC}, texte de la pastille verte`,
  },
];

export interface ContrastPair {
  readonly fg: string;
  readonly bg: readonly string[];
  /** 4,5 pour un texte courant, 3 pour un grand texte ou un élément graphique (WCAG 2.2 AA). */
  readonly min: 4.5 | 3;
  readonly usage: string;
}

const PAGE = ["bg-primary", "bg-sidebar", "bg-card", "bg-secondary", "bg-band-from", "bg-band-to"];

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { fg: "text-primary", bg: PAGE, min: 4.5, usage: "titres et données" },
  { fg: "text-secondary", bg: PAGE, min: 4.5, usage: "descriptions" },
  { fg: "text-muted", bg: PAGE, min: 4.5, usage: "métadonnées" },
  { fg: "text-nav", bg: PAGE, min: 4.5, usage: "navigation" },
  { fg: "brand-ink", bg: PAGE, min: 4.5, usage: "liens" },
  { fg: "brand-strong", bg: PAGE, min: 3, usage: "grands chiffres, logo, courbe" },
  { fg: "verdict-stop-ink", bg: PAGE, min: 4.5, usage: "texte STOP" },
  { fg: "verdict-verify-ink", bg: PAGE, min: 4.5, usage: "texte À vérifier" },
  { fg: "verdict-clear-ink", bg: PAGE, min: 4.5, usage: "texte Aucun signal" },
  { fg: "verdict-stop", bg: PAGE, min: 3, usage: "icône STOP" },
  { fg: "verdict-verify", bg: PAGE, min: 3, usage: "icône À vérifier" },
  { fg: "verdict-clear", bg: PAGE, min: 3, usage: "coche Aucun signal" },
  { fg: "verdict-stop-fg", bg: ["verdict-stop-bg"], min: 4.5, usage: "pastille STOP" },
  { fg: "verdict-verify-fg", bg: ["verdict-verify-bg"], min: 4.5, usage: "pastille À vérifier" },
  { fg: "verdict-clear-fg", bg: ["verdict-clear-bg"], min: 4.5, usage: "pastille Aucun signal" },
  {
    fg: "text-on-brand",
    bg: ["nav-active-to", "button-from"],
    min: 4.5,
    usage: "texte sur bleu (le reflet du début de dégradé reste avant le libellé)",
  },
];

/** Valeur d'un jeton dans un thème donné, constantes de marque comprises. */
export function colorValue(name: string, theme: ThemeName): string {
  const themed = COLOR_TOKENS.find((token) => token.name === name);
  if (themed) return themed[theme];
  const constant = BRAND_CONSTANTS.find((token) => token.name === name);
  if (constant) return constant.value;
  throw new Error(`Jeton inconnu : ${name}`);
}
