/**
 * Une seule source de vérité pour chaque chiffre affiché sur le site.
 * Règle : un chiffre sans source n'est pas publié. Les mêmes références, avec la phrase exacte de
 * chaque document, sont dans docs/pitch/chiffres-et-sources.md.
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
    publisher: "Odoxa pour Allianz Trade",
    title: "La fraude en entreprise, diapositives 6, 9 et 14",
    date: "juin 2026",
    url: "https://www.odoxa.fr/wp-content/uploads/2026/06/Odoxa-pour-Allianz-Trade-La-fraude-en-entreprise-16-juin-2026.pdf",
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

/**
 * Les indicateurs du marché, dans l'ordre du récit : la cible, le mode opératoire, la faille, le coût.
 * Chaque libellé reprend les mots de sa source ; la diapositive ou la page est citée au-dessus, et
 * la phrase exacte dans docs/pitch/chiffres-et-sources.md (partie A).
 */
export const MARKET_FACTS: readonly MarketFact[] = [
  // Odoxa, diapositive 6 : « au cours des 12 derniers mois », PME (10 à 249 salariés) : 60 %.
  {
    value: "60",
    unit: "%",
    label: "des PME ont subi au moins une tentative de fraude au cours des 12 derniers mois",
    source: "allianz",
  },
  // Odoxa, diapositive 9 : base, les entreprises visées ; « Fraude au faux fournisseur (faux RIB) ».
  {
    value: "42",
    unit: "%",
    label: "des entreprises visées ont subi une tentative de fraude au faux fournisseur (faux RIB)",
    source: "allianz",
  },
  // Odoxa, diapositive 14 : « Rappel téléphonique du client ou du fournisseur en cas de message de
  // modification de ses coordonnées bancaires », dispositif mis en place par 41 % des entreprises.
  {
    value: "41",
    unit: "%",
    label: "des entreprises seulement ont mis en place le rappel du fournisseur quand son RIB change",
    source: "allianz",
  },
  // OSMP 2025, page 24, relue le 5 décembre 2026 (#33) : « progression de 34 % sur l'année et
  // atteint 516 millions d'euros ».
  {
    value: "516",
    unit: "M€",
    label: "volés par manipulation en 2025 en France, en hausse de 34 %",
    source: "osmp",
  },
];
