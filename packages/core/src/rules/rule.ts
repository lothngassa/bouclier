import type {
  AlertSeverity,
  Category,
  DomainFacts,
  EmailAddress,
  Evidence,
  IbanInfo,
  PaymentRequest,
  Severity,
} from "../model/types.ts";
import type { AuthenticationResults } from "../parsing/raw-email.ts";

/** Tout ce qu'une règle peut lire. Construit une fois, partagé par toutes les règles. */
export interface RuleContext {
  readonly request: PaymentRequest;
  readonly sender: EmailAddress | null;
  readonly replyTo: EmailAddress | null;
  readonly returnPath: EmailAddress | null;
  readonly supplierDomain: string | null;
  readonly referenceIban: IbanInfo | null;
  readonly requestedIban: {
    readonly info: IbanInfo;
    readonly raw: string;
    readonly field: "iban" | "body";
  } | null;
  readonly authentication: AuthenticationResults | null;
  readonly domain: DomainFacts | null;
  readonly domainSimulated: boolean;
  /** Nom de la pièce jointe transmise avec l'email, s'il y en a une. */
  readonly attachmentName: string | null;
  readonly now: Date;
}

/** Ce qu'une règle renvoie quand elle se déclenche. */
export interface RuleHit {
  readonly severity: Severity;
  readonly title: string;
  readonly detail: string;
  readonly weight: number;
  readonly evidence?: Evidence;
  readonly simulated?: boolean;
}

/**
 * Une règle de détection : pure, déterministe, documentée.
 * Ses métadonnées alimentent le catalogue public des règles : la page /regles et l'API
 * GET /api/v1/rules, générées depuis le registre (rules/registry.ts).
 */
export interface DetectionRule {
  readonly id: `BCL-${string}`;
  readonly category: Category;
  readonly name: string;
  /** Ce que la règle vérifie, en une phrase. */
  readonly checks: string;
  /** Pourquoi c'est un signal de fraude : le mode opératoire qu'elle déjoue. */
  readonly rationale: string;
  readonly maxSeverity: AlertSeverity;
  /** Étape du pipeline. local : instantané ; domain : après l'enquête DNS ; message : texte. */
  readonly stage: "local" | "domain" | "message";
  /**
   * Vrai si la règle ne sert que tant que la facture jointe n'est pas lue : pas de relecture par
   * l'IA, ou une relecture qui n'en a tiré aucun IBAN.
   */
  readonly onlyIfInvoiceUnread?: boolean;
  evaluate(ctx: RuleContext): RuleHit | null;
}

/** Poids de référence par gravité, pour garder des règles cohérentes entre elles. */
export const WEIGHT = {
  critical: 0.6,
  high: 0.35,
  medium: 0.15,
  low: 0.05,
} as const satisfies Record<AlertSeverity, number>;

export const pass = (title: string, detail: string, extra: Partial<RuleHit> = {}): RuleHit => ({
  severity: "pass",
  title,
  detail,
  weight: 0,
  ...extra,
});
