import type { EmailInput } from "../model/types.ts";

/**
 * Lecture d'un email brut (RFC 5322), tel que fourni par "Afficher l'original" dans Gmail ou
 * Outlook, ou par un fichier .eml. On n'en garde que ce qui sert à détecter la fraude :
 * expéditeur, adresse de réponse, chemin de retour, objet, texte et résultats d'authentification.
 */

export type AuthVerdict = "pass" | "fail" | "softfail" | "neutral" | "none" | "temperror" | "permerror";

export interface AuthenticationResults {
  readonly spf?: AuthVerdict;
  readonly dkim?: AuthVerdict;
  readonly dmarc?: AuthVerdict;
}

/** Vrai si le texte ressemble à un email brut (en-têtes puis ligne vide). */
export function looksLikeRawEmail(text: string): boolean {
  const head = text.slice(0, 4000);
  return (
    /^(from|received|return-path|delivered-to|mime-version|message-id):/im.test(head) &&
    /\r?\n\r?\n/.test(head)
  );
}

function unfold(headerBlock: string): string[] {
  return headerBlock
    .replace(/\r\n/g, "\n")
    .replace(/\n[ \t]+/g, " ")
    .split("\n");
}

function headersOf(block: string): Map<string, string[]> {
  const headers = new Map<string, string[]>();
  for (const line of unfold(block)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const name = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    // Ajout en place : recopier la liste à chaque en-tête répété serait quadratique.
    const values = headers.get(name);
    if (values) values.push(value);
    else headers.set(name, [value]);
  }
  return headers;
}

/** Décode les "encoded-words" RFC 2047 : =?UTF-8?B?...?= et =?UTF-8?Q?...?=. */
export function decodeEncodedWords(value: string): string {
  return value.replace(
    /=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g,
    (_, charset: string, encoding: string, data: string) => {
      try {
        const bytes =
          encoding.toUpperCase() === "B"
            ? Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
            : qpBytes(data.replace(/_/g, " "));
        return new TextDecoder(charset.toLowerCase()).decode(bytes);
      } catch {
        return data;
      }
    },
  );
}

function qpBytes(text: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch === "=" && /^[0-9A-F]{2}$/i.test(text.slice(i + 1, i + 3))) {
      out.push(parseInt(text.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      out.push(...new TextEncoder().encode(ch));
    }
  }
  return Uint8Array.from(out);
}

function decodeBody(body: string, transferEncoding: string | undefined, charset: string): string {
  const enc = (transferEncoding ?? "").toLowerCase();
  try {
    if (enc === "base64") {
      const bytes = Uint8Array.from(atob(body.replace(/\s+/g, "")), (c) => c.charCodeAt(0));
      return new TextDecoder(charset).decode(bytes);
    }
    if (enc === "quoted-printable") {
      return new TextDecoder(charset).decode(qpBytes(body.replace(/=\r?\n/g, "")));
    }
  } catch {
    return body;
  }
  return body;
}

function param(headerValue: string | undefined, name: string): string | undefined {
  return headerValue?.match(new RegExp(`${name}\\s*=\\s*"?([^";]+)"?`, "i"))?.[1];
}

/** Trouve la partie text/plain (ou à défaut text/html, sans balises) d'un message MIME. */
function extractText(headers: Map<string, string[]>, body: string, depth = 0): string {
  const contentType = headers.get("content-type")?.[0] ?? "text/plain";
  const charset = param(contentType, "charset") ?? "utf-8";
  const encoding = headers.get("content-transfer-encoding")?.[0];

  if (/^multipart\//i.test(contentType) && depth < 5) {
    const boundary = param(contentType, "boundary");
    if (!boundary) return body;
    const parts = body.split(`--${boundary}`).slice(1, -1);
    let htmlFallback = "";
    for (const part of parts) {
      const split = part.replace(/^\r?\n/, "").search(/\r?\n\r?\n/);
      if (split < 0) continue;
      const cleaned = part.replace(/^\r?\n/, "");
      const partHeaders = headersOf(cleaned.slice(0, split));
      const partBody = cleaned.slice(split).replace(/^\r?\n\r?\n/, "");
      const type = partHeaders.get("content-type")?.[0] ?? "text/plain";
      if (/^text\/plain/i.test(type) || /^multipart\//i.test(type)) {
        const text = extractText(partHeaders, partBody, depth + 1);
        if (text.trim()) return text;
      } else if (/^text\/html/i.test(type) && !htmlFallback) {
        htmlFallback = extractText(partHeaders, partBody, depth + 1);
      }
    }
    return htmlFallback;
  }

  const text = decodeBody(body, encoding, charset);
  return /^text\/html/i.test(contentType) ? htmlToText(text) : text;
}

/**
 * Retire les blocs <script> et <style> en un seul passage linéaire. Une expression régulière
 * paresseuse avec référence arrière serait quadratique sur un email piégé (ReDoS).
 */
export function stripBlocks(html: string, tags: readonly string[] = ["script", "style"]): string {
  let text = html;
  for (const tag of tags) {
    const lower = text.toLowerCase();
    const open = `<${tag}`;
    const close = `</${tag}>`;
    let out = "";
    let cursor = 0;
    for (;;) {
      const start = lower.indexOf(open, cursor);
      if (start === -1) {
        out += text.slice(cursor);
        break;
      }
      out += text.slice(cursor, start);
      const end = lower.indexOf(close, start);
      if (end === -1) break;
      cursor = end + close.length;
    }
    text = out;
  }
  return text;
}

function htmlToText(html: string): string {
  return (
    stripBlocks(html)
      .replace(/<br\s*\/?>|<\/p>|<\/div>/gi, "\n")
      // Une balise ne contient pas de « < » : chaque tentative s'arrête au chevron suivant, ce qui
      // garde la lecture linéaire sur une suite de « < » jamais refermés.
      .replace(/<[^<>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      // « &amp; » en dernier : « &amp;lt; » doit rester « &lt; », comme dans un client mail.
      .replace(/&amp;/g, "&")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/** Extrait spf=, dkim=, dmarc= d'un en-tête Authentication-Results (RFC 8601). */
export function parseAuthenticationResults(value: string | undefined): AuthenticationResults | null {
  if (!value) return null;
  const pick = (method: string): AuthVerdict | undefined =>
    new RegExp(`\\b${method}\\s*=\\s*(pass|fail|softfail|neutral|none|temperror|permerror)`, "i")
      .exec(value)?.[1]
      ?.toLowerCase() as AuthVerdict | undefined;
  const results = { spf: pick("spf"), dkim: pick("dkim"), dmarc: pick("dmarc") };
  return results.spf || results.dkim || results.dmarc
    ? Object.fromEntries(Object.entries(results).filter(([, v]) => v !== undefined))
    : null;
}

export function parseRawEmail(raw: string): EmailInput {
  const text = raw.replace(/\r\n/g, "\n");
  const split = text.indexOf("\n\n");
  const headerBlock = split >= 0 ? text.slice(0, split) : text;
  const body = split >= 0 ? text.slice(split + 2) : "";
  const headers = headersOf(headerBlock);
  const first = (name: string) => {
    const value = headers.get(name)?.[0];
    return value === undefined ? undefined : decodeEncodedWords(value);
  };

  const returnPath = first("return-path")?.replace(/[<>]/g, "");
  const replyTo = first("reply-to");
  const authenticationResults = headers.get("authentication-results")?.join("; ");

  return {
    from: first("from") ?? "",
    subject: first("subject") ?? "",
    body: extractText(headers, body).trim(),
    ...(replyTo ? { replyTo } : {}),
    ...(returnPath ? { returnPath } : {}),
    ...(authenticationResults ? { authenticationResults } : {}),
  };
}
