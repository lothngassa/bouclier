import type { EmailAddress } from "../model/types.ts";

/** Messageries gratuites : une entreprise n'y envoie pas ses factures. */
export const FREE_MAIL_PROVIDERS: ReadonlySet<string> = new Set([
  "aol.com",
  "free.fr",
  "gmail.com",
  "gmx.com",
  "gmx.fr",
  "googlemail.com",
  "hotmail.com",
  "hotmail.fr",
  "icloud.com",
  "laposte.net",
  "live.com",
  "live.fr",
  "mail.com",
  "me.com",
  "orange.fr",
  "outlook.com",
  "outlook.fr",
  "proton.me",
  "protonmail.com",
  "sfr.fr",
  "tutanota.com",
  "wanadoo.fr",
  "yahoo.com",
  "yahoo.fr",
  "yandex.com",
  "zoho.com",
]);

const DOMAIN_PATTERN = /^(?=.{3,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

export function isValidDomain(domain: string): boolean {
  return DOMAIN_PATTERN.test(domain);
}

/** Accepte une URL, une adresse email ou un domaine, et renvoie le domaine nu (ou null). */
export function toDomain(input: string): string | null {
  let value = input.trim().toLowerCase();
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^www\./, "");
  if (value.includes("@")) value = value.slice(value.lastIndexOf("@") + 1);
  value = asciiHost(value.split(/[/?#:]/)[0] ?? "") ?? "";
  return isValidDomain(value) ? value : null;
}

/** Vrai si le texte ne contient que des caractères ASCII imprimables. */
const isPrintableAscii = (value: string) => /^[ -~]*$/.test(value);

/**
 * Forme ASCII d'un nom de domaine international (IDNA, « punycode ») : lumen-impression.fr
 * écrit avec un « o » cyrillique (U+043E) devient xn--lumen-impressin-….fr. L'API URL,
 * présente dans Node comme dans le navigateur, fait la conversion.
 */
function asciiHost(host: string): string | null {
  if (isPrintableAscii(host)) return host;
  try {
    return new URL(`http://${host}`).hostname;
  } catch {
    return null;
  }
}

export function isFreeMailProvider(domain: string): boolean {
  return FREE_MAIL_PROVIDERS.has(domain);
}

/**
 * Extrait l'adresse d'un en-tête "Nom <adresse>" ou d'une adresse seule.
 *
 * L'adresse réelle est la dernière entre chevrons, hors guillemets : un fraudeur peut écrire
 * l'adresse du vrai fournisseur dans le nom affiché, "Lumen <factures@lumen.fr>" <x@autre.com>,
 * pour que la première adresse lue soit la bonne.
 */
/**
 * Retire les passages entre guillemets, échappements compris, en un seul passage linéaire.
 * Une expression régulière relancerait la recherche à chaque guillemet échappé : quadratique
 * sur un en-tête piégé. Un guillemet jamais refermé laisse la suite telle quelle.
 */
function withoutQuotedStrings(header: string): string {
  let out = "";
  let quoteStart = -1;
  for (let i = 0; i < header.length; i++) {
    const ch = header.charAt(i);
    if (quoteStart >= 0) {
      if (ch === "\\") i++;
      else if (ch === '"') quoteStart = -1;
    } else if (ch === '"') {
      quoteStart = i;
    } else {
      out += ch;
    }
  }
  return quoteStart >= 0 ? out + header.slice(quoteStart) : out;
}

export function parseEmailAddress(header: string | undefined): EmailAddress | null {
  if (!header) return null;
  const outsideQuotes = withoutQuotedStrings(header);
  const angle = [...outsideQuotes.matchAll(/<([^<>]+)>/g)].at(-1);
  const candidate = (angle?.[1] ?? header).trim().toLowerCase();
  const match = /^[^\s@<>"]+@([^\s@<>"]+\.[^\s@<>".]{2,})$/.exec(candidate);
  if (!match?.[1]) return null;
  const domain = toDomain(match[1]);
  if (!domain) return null;
  return isPrintableAscii(match[1])
    ? { address: candidate, domain }
    : { address: candidate, domain, unicodeDomain: match[1] };
}

/** Adresses email écrites dans le nom affiché d'un en-tête "Nom <adresse>". */
export function displayedAddresses(header: string | undefined): EmailAddress[] {
  if (!header) return [];
  const real = header.lastIndexOf("<");
  if (real <= 0) return [];
  const display = header.slice(0, real);
  // Une adresse commence au début d'un mot : sans cette ancre, chaque position d'un long mot
  // sans « @ » relancerait une lecture jusqu'à sa fin (quadratique). Les adresses trouvées
  // restent les mêmes, puisque la recherche part de toute façon du début du mot.
  return [...display.matchAll(/(?<![^\s<>"@])[^\s<>"@]+@[^\s<>"@]+\.[^\s<>"@.]{2,}/g)]
    .map((m) => parseEmailAddress(m[0]))
    .filter((a): a is EmailAddress => a !== null);
}

const SECOND_LEVEL_SUFFIXES = new Set(["co", "com", "net", "org", "gouv", "asso"]);

/** "Marque" d'un domaine, sans extension : lumen-impression.fr devient lumen-impression. */
export function brandOf(domain: string): string {
  const parts = domain.split(".");
  if (parts.length >= 3 && SECOND_LEVEL_SUFFIXES.has(parts.at(-2) ?? "")) return parts.at(-3) ?? domain;
  return parts.length >= 2 ? (parts.at(-2) ?? domain) : domain;
}

export function tldOf(domain: string): string {
  return domain.split(".").at(-1) ?? "";
}
