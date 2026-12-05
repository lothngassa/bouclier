import type { DomainRegistry } from "@bouclier/core";
import { isValidDomain } from "@bouclier/core";

/**
 * Date de création d'un domaine via RDAP (RFC 9083), le successeur normalisé de WHOIS.
 * rdap.org redirige vers le registre compétent (AFNIC pour .fr, Verisign pour .com...).
 */

interface RdapDomain {
  readonly events?: readonly { readonly eventAction: string; readonly eventDate: string }[];
}

export interface RdapOptions {
  readonly baseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetch?: typeof fetch;
}

export class RdapDomainRegistry implements DomainRegistry {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: RdapOptions = {}) {
    this.baseUrl = options.baseUrl ?? "https://rdap.org/domain/";
    this.timeoutMs = options.timeoutMs ?? 5000;
    this.fetchImpl = options.fetch ?? fetch;
  }

  async registeredAt(domain: string): Promise<string | null> {
    if (!isValidDomain(domain)) return null;
    try {
      const res = await this.fetchImpl(`${this.baseUrl}${encodeURIComponent(domain)}`, {
        headers: { accept: "application/rdap+json" },
        signal: AbortSignal.timeout(this.timeoutMs),
        redirect: "follow",
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as RdapDomain;
      const date = data.events?.find((e) => e.eventAction === "registration")?.eventDate;
      return date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : null;
    } catch {
      return null;
    }
  }
}
