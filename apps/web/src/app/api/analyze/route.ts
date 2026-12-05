import { z } from "zod";
import { analyze } from "@/lib/analyze";
import { jsonError, rateLimited } from "@/lib/guard";

export const maxDuration = 60;

const MAX_ATTACHMENT_BASE64 = 4_000_000; // ~3 Mo de fichier

const Body = z.object({
  supplierName: z.string().max(200).default(""),
  supplierDomain: z.string().max(253).default(""),
  supplierIban: z.string().max(64).default(""),
  from: z.string().max(320).default(""),
  replyTo: z.string().max(320).default(""),
  subject: z.string().max(500).default(""),
  body: z.string().max(20_000).default(""),
  iban: z.string().max(64).default(""),
  attachment: z
    .object({
      name: z.string().max(200),
      mediaType: z.enum(["application/pdf", "image/png", "image/jpeg", "image/webp"]),
      data: z
        .string()
        .max(MAX_ATTACHMENT_BASE64)
        .regex(/^[A-Za-z0-9+/=]+$/),
    })
    .optional(),
});

export async function POST(req: Request) {
  if (rateLimited(req)) return jsonError("Trop de requêtes, réessayez dans une minute.", 429);

  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return jsonError("Requête illisible.", 400);
  }
  if (!parsed.success) return jsonError("Données invalides ou trop volumineuses.", 400);

  const { attachment, ...input } = parsed.data;
  if (!input.from && !input.body && !input.iban && !attachment) {
    return jsonError("Collez au moins l'email reçu, un IBAN ou une facture.", 400);
  }

  try {
    const result = await analyze(input, attachment);
    return Response.json(result);
  } catch (err) {
    console.error("analyze failed", err);
    return jsonError("L'analyse a échoué, réessayez.", 500);
  }
}
