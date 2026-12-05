import type { DmarcPolicy, DnsFacts, DnsResolver, SpfPolicy } from "@bouclier/core";
import { isValidDomain } from "@bouclier/core";

/**
 * Résolveur DNS par DNS-over-HTTPS (RFC 8484, format JSON).
 *
 * Pourquoi DoH plutôt que le module dns de Node : le même code tourne en local, sur Vercel
 * (fonctions serverless) et à l'edge, avec un chiffrement de bout en bout et deux résolveurs
 * publics de secours. Lecture seule, informations publiques uniquement.
 */

type Fetch = typeof fetch;

interface DohResponse {
  readonly Status: number;
  readonly Answer?: readonly { readonly type: number; readonly data: string }[];
}

const RECORD = { A: 1, NS: 2, MX: 15, TXT: 16 } as const;
const NXDOMAIN = 3;

export const DEFAULT_DOH_ENDPOINTS = [
  "https://cloudflare-dns.com/dns-query",
  "https://dns.google/resolve",
] as const;

export interface DohOptions {
  readonly endpoints?: readonly string[];
  readonly timeoutMs?: number;
  readonly fetch?: Fetch;
}

export function parseSpfPolicy(record: string): SpfPolicy {
  const qualifier = record.match(/([~?+-])?all\b/i);
  if (!qualifier) return "soft";
  switch (qualifier[1]) {
    case "-":
      return "strict";
    case "~":
      return "soft";
    case "?":
      return "neutral";
    default:
      return "open";
  }
}

export function parseDmarcPolicy(record: string): DmarcPolicy {
  const p = record.match(/;\s*p\s*=\s*(\w+)/i)?.[1]?.toLowerCase();
  return p === "reject" || p === "quarantine" ? p : "none";
}

export class DohDnsResolver implements DnsResolver {
  private readonly endpoints: readonly string[];
  private readonly timeoutMs: number;
  private readonly fetchImpl: Fetch;

  constructor(options: DohOptions = {}) {
    this.endpoints = options.endpoints ?? DEFAULT_DOH_ENDPOINTS;
    this.timeoutMs = options.timeoutMs ?? 3500;
    this.fetchImpl = options.fetch ?? fetch;
  }

  private async query(name: string, type: keyof typeof RECORD): Promise<DohResponse | null> {
    for (const endpoint of this.endpoints) {
      try {
        const url = `${endpoint}?name=${encodeURIComponent(name)}&type=${type}`;
        const res = await this.fetchImpl(url, {
          headers: { accept: "application/dns-json" },
          signal: AbortSignal.timeout(this.timeoutMs),
          cache: "no-store",
        });
        if (res.ok) return (await res.json()) as DohResponse;
      } catch {
        // résolveur suivant
      }
    }
    return null;
  }

  private static txt(response: DohResponse | null): string[] {
    return (response?.Answer ?? [])
      .filter((a) => a.type === RECORD.TXT)
      .map((a) => a.data.replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
  }

  async inspect(domain: string): Promise<DnsFacts | null> {
    if (!isValidDomain(domain)) return null;
    const [ns, mx, txt, dmarc] = await Promise.all([
      this.query(domain, "NS"),
      this.query(domain, "MX"),
      this.query(domain, "TXT"),
      this.query(`_dmarc.${domain}`, "TXT"),
    ]);
    if (!ns) return null;

    const spfRecord = DohDnsResolver.txt(txt).find((v) => v.toLowerCase().startsWith("v=spf1"));
    const dmarcRecord = DohDnsResolver.txt(dmarc).find((v) => v.toUpperCase().startsWith("V=DMARC1"));
    return {
      exists: ns.Status !== NXDOMAIN,
      mx: (mx?.Answer ?? []).some((a) => a.type === RECORD.MX),
      spf: spfRecord
        ? { present: true, record: spfRecord, policy: parseSpfPolicy(spfRecord) }
        : { present: false },
      dmarc: dmarcRecord
        ? { present: true, record: dmarcRecord, policy: parseDmarcPolicy(dmarcRecord) }
        : { present: false },
    };
  }
}
