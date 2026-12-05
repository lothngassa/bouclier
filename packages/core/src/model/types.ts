/**
 * Modèle du domaine Bouclier.
 *
 * Vocabulaire :
 * - PaymentRequest : ce que la PME a reçu (un email qui demande un paiement) et ce qu'elle sait déjà
 *   de son fournisseur (le "référentiel").
 * - Finding : un constat produit par une règle de détection ou par la revue du message.
 * - AnalysisReport : le verdict final, explicable constat par constat.
 */

export type Severity = "critical" | "high" | "medium" | "low" | "pass";
export type AlertSeverity = Exclude<Severity, "pass">;
export type Category = "iban" | "sender" | "domain" | "message";
export type Verdict = "stop" | "verify" | "clear";

/** Ce que l'entreprise sait déjà de son fournisseur. */
export interface SupplierProfile {
  readonly name?: string;
  readonly domain?: string;
  readonly iban?: string;
}

/** L'email reçu, tel que collé par l'utilisateur ou extrait d'un fichier .eml. */
export interface EmailInput {
  readonly from: string;
  readonly replyTo?: string;
  readonly returnPath?: string;
  readonly subject: string;
  readonly body: string;
  /** En-tête Authentication-Results brut, quand l'email original est fourni. */
  readonly authenticationResults?: string;
}

export interface PaymentRequest {
  readonly supplier: SupplierProfile;
  readonly email: EmailInput;
  /** IBAN saisi explicitement. Sinon, il est cherché dans le message. */
  readonly iban?: string;
}

/** Une pièce jointe (facture) transmise telle quelle au relecteur du message. */
export interface Attachment {
  readonly name: string;
  readonly mediaType: "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
  readonly data: string;
}

export type EvidenceField = "from" | "replyTo" | "returnPath" | "subject" | "body" | "iban";

/** Extrait exact du message qui justifie un constat : il sert à l'annoter dans l'interface. */
export interface Evidence {
  readonly field: EvidenceField;
  readonly quote: string;
}

export interface Finding {
  readonly ruleId: string;
  readonly category: Category;
  readonly severity: Severity;
  readonly title: string;
  readonly detail: string;
  /** Contribution au risque, entre 0 et 1 (combinaison "noisy-OR"). */
  readonly weight: number;
  readonly source: "rule" | "ai";
  readonly evidence?: Evidence;
  /** Vrai si le constat repose sur des données de démonstration simulées. */
  readonly simulated?: boolean;
}

export type SpfPolicy = "strict" | "soft" | "neutral" | "open";
export type DmarcPolicy = "reject" | "quarantine" | "none";

export interface DnsFacts {
  readonly exists: boolean;
  readonly mx: boolean;
  readonly spf: { readonly present: boolean; readonly record?: string; readonly policy?: SpfPolicy };
  readonly dmarc: { readonly present: boolean; readonly record?: string; readonly policy?: DmarcPolicy };
}

export interface DomainFacts extends DnsFacts {
  readonly domain: string;
  readonly registeredAt: string | null;
  readonly source: "live" | "fixture";
}

export interface MessageSignal {
  readonly title: string;
  readonly detail: string;
  readonly severity: AlertSeverity;
  /** Citation exacte du message, si le signal s'appuie sur un passage précis. */
  readonly quote: string | null;
}

export interface MessageReview {
  readonly signals: readonly MessageSignal[];
  readonly summary: string;
  readonly actions: readonly string[];
  readonly extracted: {
    readonly iban: string | null;
    readonly amount: string | null;
    readonly supplierName: string | null;
  };
}

export interface IbanInfo {
  readonly normalized: string;
  readonly formatted: string;
  readonly valid: boolean;
  readonly reason?: string;
  readonly country: string;
  readonly countryName: string;
  readonly bankCode?: string;
  readonly bankName?: string;
}

export interface EmailAddress {
  readonly address: string;
  /** Domaine en ASCII, celui qu'interrogent le DNS et le registre (xn--… pour un nom accentué). */
  readonly domain: string;
  /** Le domaine tel qu'il s'affiche, quand il contient des lettres hors ASCII. */
  readonly unicodeDomain?: string;
}

export interface AnalysisReport {
  readonly score: number;
  readonly verdict: Verdict;
  readonly headline: string;
  readonly summary: string;
  readonly actions: readonly string[];
  readonly findings: readonly Finding[];
  readonly iban: IbanInfo | null;
  readonly sender: EmailAddress | null;
  readonly domain: DomainFacts | null;
  readonly meta: {
    readonly engineVersion: string;
    readonly rulesEvaluated: number;
    readonly durationMs: number;
    readonly reviewer: "ai" | "heuristics";
    readonly reviewerNote?: string;
  };
}
