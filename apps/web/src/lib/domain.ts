// Analyse des adresses email et des domaines "sosies" (typosquatting).

export const FREE_PROVIDERS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "outlook.fr",
  "hotmail.com",
  "hotmail.fr",
  "live.com",
  "live.fr",
  "yahoo.com",
  "yahoo.fr",
  "icloud.com",
  "me.com",
  "aol.com",
  "gmx.com",
  "gmx.fr",
  "laposte.net",
  "orange.fr",
  "wanadoo.fr",
  "free.fr",
  "sfr.fr",
  "proton.me",
  "protonmail.com",
  "mail.com",
  "yandex.com",
  "zoho.com",
  "tutanota.com",
]);

const DOMAIN_RE = /^(?=.{3,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

export function isValidDomain(domain: string): boolean {
  return DOMAIN_RE.test(domain);
}

export function cleanDomain(input: string): string | null {
  let d = input.trim().toLowerCase();
  d = d.replace(/^[a-z]+:\/\//, "").replace(/^www\./, "");
  d = d.split(/[/?#:]/)[0];
  if (d.includes("@")) d = d.split("@").pop() ?? "";
  return isValidDomain(d) ? d : null;
}

export function extractEmail(header: string): { address: string; domain: string } | null {
  const angle = header.match(/<([^>]+)>/);
  const candidate = (angle ? angle[1] : header).trim().toLowerCase();
  const m = candidate.match(/^[a-z0-9._%+'-]+@([a-z0-9.-]+\.[a-z]{2,})$/);
  if (!m) return null;
  const domain = cleanDomain(m[1]);
  return domain ? { address: candidate, domain } : null;
}

/** Retire l'extension pour comparer la "marque" : lumen-impression.fr -> lumen-impression */
function brandLabel(domain: string): string {
  const parts = domain.split(".");
  // gère les cas co.uk, com.fr...
  if (parts.length >= 3 && ["co", "com", "net", "org"].includes(parts[parts.length - 2])) {
    return parts[parts.length - 3];
  }
  return parts.length >= 2 ? parts[parts.length - 2] : domain;
}

// Caractères que les fraudeurs substituent pour tromper l'œil.
function skeleton(s: string): string {
  return s
    .replace(/rn/g, "m")
    .replace(/vv/g, "w")
    .replace(/0/g, "o")
    .replace(/[1l|]/g, "i")
    .replace(/5/g, "s")
    .replace(/3/g, "e")
    .replace(/-/g, "");
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

export type DomainComparison = { kind: "same" } | { kind: "lookalike"; why: string } | { kind: "different" };

export function compareDomains(sender: string, known: string): DomainComparison {
  if (sender === known || sender.endsWith("." + known)) return { kind: "same" };

  const a = brandLabel(sender);
  const b = brandLabel(known);

  if (a === b) {
    return {
      kind: "lookalike",
      why: `même nom « ${b} » mais extension différente (.${sender.split(".").pop()} au lieu de .${known.split(".").pop()})`,
    };
  }
  if (skeleton(a) === skeleton(b)) {
    return {
      kind: "lookalike",
      why: "lettres remplacées par des caractères qui se ressemblent (ex. l ↔ i, rn ↔ m, 0 ↔ o)",
    };
  }
  const dist = levenshtein(a, b);
  if (dist > 0 && dist <= 2 && b.length >= 5) {
    return {
      kind: "lookalike",
      why: `seulement ${dist} caractère${dist > 1 ? "s" : ""} de différence avec le vrai domaine`,
    };
  }
  if (b.length >= 5 && a.includes(b)) {
    return { kind: "lookalike", why: `le vrai nom « ${b} » a été rallongé (« ${a} »)` };
  }
  return { kind: "different" };
}
