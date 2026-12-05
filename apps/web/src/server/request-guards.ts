/**
 * Gardes de requête de l'API publique. Module sans dépendance serveur, testé seul.
 *
 * Next.js ne borne pas le corps lu par un route handler : seule la plateforme le fait (4,5 Mo
 * sur Vercel). Le corps est donc lu par morceaux et la lecture s'arrête dès que la limite est
 * franchie, même si l'en-tête content-length est absent ou ment.
 */

/**
 * Plus grand corps accepté par POST /api/v1/analyses, en octets. Le schéma tolère une facture
 * de 4 000 000 caractères en base64 et un email original de 200 000 caractères : un envoi
 * légitime tient sous cette limite, alignée sur celle de Vercel pour un comportement identique
 * en local et en production.
 */
export const MAX_ANALYSIS_BODY_BYTES = 4_500_000;

export type JsonBody =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly status: 400 | 413 | 415; readonly title: string; readonly detail: string };

const UNSUPPORTED: JsonBody = {
  ok: false,
  status: 415,
  title: "Type de contenu non pris en charge",
  detail: "Envoyez le corps en application/json.",
};

const UNREADABLE: JsonBody = {
  ok: false,
  status: 400,
  title: "Corps de requête illisible",
  detail: "Le corps doit être un document JSON.",
};

const tooLarge = (maxBytes: number): JsonBody => ({
  ok: false,
  status: 413,
  title: "Corps de requête trop volumineux",
  detail: `Le corps ne doit pas dépasser ${(maxBytes / 1_000_000).toLocaleString("fr-FR")} Mo.`,
});

/** Décode un segment d'URL, ou null si son encodage est invalide (« % » isolé, UTF-8 cassé). */
export function decodeSegment(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/** Vrai pour application/json, avec ou sans paramètre (charset). */
export function isJsonContentType(header: string | null): boolean {
  return header?.split(";")[0]?.trim().toLowerCase() === "application/json";
}

/** Lit un corps JSON sans jamais conserver plus de `maxBytes` octets en mémoire. */
export async function readJsonBody(req: Request, maxBytes: number): Promise<JsonBody> {
  if (!isJsonContentType(req.headers.get("content-type"))) return UNSUPPORTED;
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return tooLarge(maxBytes);
  if (!req.body) return UNREADABLE;

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return tooLarge(maxBytes);
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return {
      ok: true,
      value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown,
    };
  } catch {
    return UNREADABLE;
  }
}
