/**
 * Une seule source de vérité pour chaque chiffre affiché sur le site.
 * Règle : un chiffre sans source n'est pas publié. Les mêmes références alimentent
 * docs/research/market-brief.md.
 */

export interface Source {
  readonly id: string;
  readonly publisher: string;
  readonly title: string;
  readonly date: string;
  readonly url: string;
}

export const SOURCES = {
  allianz: {
    id: "allianz",
    publisher: "Allianz Trade et Odoxa",
    title: "Baromètre de la fraude en entreprise",
    date: "juin 2026",
    url: "https://presseagence.fr/paris-fraude-en-entreprise-une-menace-generalisee-et-en-forte-acceleration-selon-une-etude/",
  },
  osmp: {
    id: "osmp",
    publisher: "Banque de France",
    title: "Rapport 2025 de l'Observatoire de la sécurité des moyens de paiement",
    date: "septembre 2026",
    url: "https://www.banque-france.fr/system/files/2026-09/Rapport_2025_de_l_OSMP.pdf",
  },
  cybermalveillance: {
    id: "cybermalveillance",
    publisher: "Cybermalveillance.gouv.fr",
    title: "Rapport d'activité 2025",
    date: "mars 2026",
    url: "https://www.cybermalveillance.gouv.fr/medias/2026/03/CP-RA2026.pdf",
  },
  ficheReflexe: {
    id: "ficheReflexe",
    publisher: "Cybermalveillance.gouv.fr",
    title: "Fiche réflexe : la fraude au virement",
    date: "2024",
    url: "https://www.cybermalveillance.gouv.fr/medias/2023/05/240208_FicheReflexe_FraudeVirement.pdf",
  },
  fauxRib: {
    id: "fauxRib",
    publisher: "Cybermalveillance.gouv.fr",
    title: "Que faire en cas de fraude au virement ou au faux RIB ?",
    date: "consultée en décembre 2026",
    url: "https://www.cybermalveillance.gouv.fr/tous-nos-contenus/fiches-reflexes/que-faire-en-cas-de-fraude-au-virement-ou-au-faux-rib",
  },
  bdfFaq: {
    id: "bdfFaq",
    publisher: "Banque de France",
    title: "FAQ : incidents et litiges relatifs aux virements SEPA",
    date: "consultée en décembre 2026",
    url: "https://www.banque-france.fr/fr/foire-aux-questions-les-incidents-et-litiges-relatifs-aux-virements-sepa",
  },
  epc: {
    id: "epc",
    publisher: "European Payments Council",
    title: "SEPA Credit Transfer Rulebook 2025, section 4.3.2.3",
    date: "novembre 2024",
    url: "https://europeanpaymentscouncil.eu/sites/default/files/kb/file/2024-11/EPC125-05%202025%20SCT%20Rulebook%20version%201.0.pdf",
  },
  ic3: {
    id: "ic3",
    publisher: "FBI IC3",
    title: "Internet Crime Report 2025",
    date: "2026",
    url: "https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf",
  },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

export interface MarketFact {
  readonly value: string;
  readonly unit?: string;
  readonly label: string;
  readonly source: SourceId;
}

/** Les indicateurs du marché, dans l'ordre du récit : la cible, le mode opératoire, la faille, le coût. */
export const MARKET_FACTS: readonly MarketFact[] = [
  {
    value: "60",
    unit: "%",
    label: "des PME françaises ont subi au moins une tentative de fraude en un an",
    source: "allianz",
  },
  {
    value: "42",
    unit: "%",
    label: "des fraudes externes passent par un faux fournisseur ou un changement de RIB",
    source: "allianz",
  },
  {
    value: "41",
    unit: "%",
    label: "des entreprises seulement rappellent le fournisseur quand son RIB change",
    source: "allianz",
  },
  {
    value: "516",
    unit: "M€",
    label: "volés par manipulation en 2025 en France, en hausse de 34 %",
    source: "osmp",
  },
];
