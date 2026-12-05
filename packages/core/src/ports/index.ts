/**
 * Ports de l'architecture hexagonale.
 *
 * Le moteur ne sait pas comment on interroge le DNS, le registre des domaines ou un modèle d'IA :
 * il dépend de ces interfaces. Les adaptateurs concrets vivent dans @bouclier/infra, et les tests
 * utilisent des doublures déterministes.
 */
import type { Attachment, DnsFacts, Finding, MessageReview, PaymentRequest } from "../model/types.ts";

export interface DnsResolver {
  /** Faits DNS publics d'un domaine. Ne lève jamais : renvoie null si le réseau est indisponible. */
  inspect(domain: string): Promise<DnsFacts | null>;
}

export interface DomainRegistry {
  /** Date d'enregistrement du domaine (ISO 8601), ou null si inconnue. */
  registeredAt(domain: string): Promise<string | null>;
}

export interface MessageReviewInput {
  readonly request: PaymentRequest;
  readonly findings: readonly Finding[];
  readonly attachment?: Attachment;
}

export interface MessageReviewer {
  /** Analyse le message (et la facture) pour y repérer l'ingénierie sociale. Peut lever. */
  review(input: MessageReviewInput): Promise<MessageReview>;
}

export interface Clock {
  now(): Date;
}

export interface EngineDependencies {
  readonly dns: DnsResolver;
  readonly registry: DomainRegistry;
  readonly reviewer?: MessageReviewer;
  readonly clock?: Clock;
  /** Domaines dont les faits viennent de données de démonstration. */
  readonly isSimulated?: (domain: string) => boolean;
}
