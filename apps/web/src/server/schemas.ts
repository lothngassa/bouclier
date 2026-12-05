import { z } from "zod";

/** Contrat d'entrée de POST /api/v1/analyses. Toute donnée externe est validée ici. */

const text = (max: number) => z.string().trim().max(max);

/** Un email compte s'il porte au moins un champ non vide (les champs sont déjà rognés). */
const hasContent = (email?: { from: string; replyTo?: string | undefined; subject: string; body: string }) =>
  email !== undefined && [email.from, email.replyTo, email.subject, email.body].some(Boolean);

export const AnalysisRequestSchema = z
  .object({
    supplier: z
      .object({
        name: text(200).optional(),
        domain: text(253).optional(),
        iban: text(64).optional(),
      })
      .default({}),
    email: z
      .object({
        from: text(320).default(""),
        replyTo: text(320).optional(),
        subject: text(500).default(""),
        body: text(30_000).default(""),
      })
      .optional(),
    rawEmail: z.string().max(200_000).optional(),
    iban: text(64).optional(),
    attachment: z
      .object({
        name: text(200),
        mediaType: z.enum(["application/pdf", "image/png", "image/jpeg", "image/webp"]),
        data: z
          .string()
          .max(4_000_000)
          .regex(/^[A-Za-z0-9+/=]+$/),
      })
      .optional(),
  })
  // Un formulaire envoyé vide garde ses champs (chaînes vides) : sans ce contrôle, il recevait
  // « Aucun signal majeur détecté ».
  .refine((v) => hasContent(v.email) || v.rawEmail?.trim() || v.iban || v.attachment, {
    message: "Fournissez au moins l'email reçu, l'email original, un IBAN ou une facture.",
  });

export type AnalysisRequest = z.infer<typeof AnalysisRequestSchema>;
