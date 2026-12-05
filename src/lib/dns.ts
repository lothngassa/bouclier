import "server-only";
import { isValidDomain } from "./domain";

// Vérifications 100 % passives : uniquement des informations publiques
// (DNS via DNS-over-HTTPS, date de création via RDAP). Aucun scan, aucune intrusion.

export type DomainFacts = {
  domain: string;
  exists: boolean;
  mx: boolean;
  spf: { present: boolean; record?: string; policy?: "strict" | "soft" | "neutral" | "open" };
  dmarc: { present: boolean; record?: string; policy?: "reject" | "quarantine" | "none" };
  ageDays: number | null;
  createdAt: string | null;
  simulated?: boolean;
  errors: string[];
};

type DohAnswer = { Status: number; Answer?: { type: number; data: string }[] };

const DOH_ENDPOINTS = [
  "https://cloudflare-dns.com/dns-query",
  "https://dns.google/resolve",
];

async function doh(name: string, type: "TXT" | "MX" | "NS" | "A"): Promise<DohAnswer | null> {
  for (const endpoint of DOH_ENDPOINTS) {
    try {
      const url = `${endpoint}?name=${encodeURIComponent(name)}&type=${type}`;
      const res = await fetch(url, {
        headers: { accept: "application/dns-json" },
        signal: AbortSignal.timeout(3500),
        cache: "no-store",
      });
      if (res.ok) return (await res.json()) as DohAnswer;
    } catch {
      // on essaie le résolveur suivant
    }
  }
  return null;
}

function txtValues(answer: DohAnswer | null): string[] {
  return (answer?.Answer ?? [])
    .filter((a) => a.type === 16)
    .map((a) => a.data.replace(/^"|"$/g, "").replace(/"\s*"/g, ""));
}

async function registrationDate(domain: string): Promise<string | null> {
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { accept: "application/rdap+json" },
      signal: AbortSignal.timeout(5000),
      redirect: "follow",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { events?: { eventAction: string; eventDate: string }[] };
    return data.events?.find((e) => e.eventAction === "registration")?.eventDate ?? null;
  } catch {
    return null;
  }
}

export async function inspectDomain(domain: string): Promise<DomainFacts> {
  const facts: DomainFacts = {
    domain,
    exists: false,
    mx: false,
    spf: { present: false },
    dmarc: { present: false },
    ageDays: null,
    createdAt: null,
    errors: [],
  };
  if (!isValidDomain(domain)) {
    facts.errors.push("Nom de domaine invalide");
    return facts;
  }

  const [ns, mx, txt, dmarc, created] = await Promise.all([
    doh(domain, "NS"),
    doh(domain, "MX"),
    doh(domain, "TXT"),
    doh(`_dmarc.${domain}`, "TXT"),
    registrationDate(domain),
  ]);

  if (!ns) {
    facts.errors.push("Résolution DNS indisponible");
    return facts;
  }
  // Status 3 = NXDOMAIN : le domaine n'existe pas.
  facts.exists = ns.Status !== 3;
  facts.mx = (mx?.Answer ?? []).some((a) => a.type === 15);

  const spf = txtValues(txt).find((v) => v.toLowerCase().startsWith("v=spf1"));
  if (spf) {
    const all = spf.match(/([~?+-])?all\b/i);
    const q = all?.[1] ?? "+";
    facts.spf = {
      present: true,
      record: spf,
      policy: q === "-" ? "strict" : q === "~" ? "soft" : q === "?" ? "neutral" : all ? "open" : "soft",
    };
  }

  const dm = txtValues(dmarc).find((v) => v.toUpperCase().startsWith("V=DMARC1"));
  if (dm) {
    const p = dm.match(/;\s*p\s*=\s*(\w+)/i)?.[1]?.toLowerCase();
    facts.dmarc = {
      present: true,
      record: dm,
      policy: p === "reject" ? "reject" : p === "quarantine" ? "quarantine" : "none",
    };
  }

  if (created) {
    facts.createdAt = created;
    facts.ageDays = Math.floor((Date.now() - new Date(created).getTime()) / 86_400_000);
  }
  return facts;
}
