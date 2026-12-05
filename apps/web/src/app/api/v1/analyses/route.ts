import { analyzePayment, parseRawEmail, type PipelineEvent } from "@bouclier/core";
import { engineDependencies } from "@/server/engine";
import { problem, rateLimit } from "@/server/http";
import { MAX_ANALYSIS_BODY_BYTES, readJsonBody } from "@/server/request-guards";
import { AnalysisRequestSchema } from "@/server/schemas";

export const maxDuration = 60;

/**
 * POST /api/v1/analyses
 *
 * Analyse une demande de paiement et diffuse la progression en NDJSON (application/x-ndjson) :
 * une ligne JSON par événement du pipeline (étape, constat, rapport final). L'interface affiche
 * ainsi l'enquête réelle, étape par étape.
 */
export async function POST(req: Request): Promise<Response> {
  const limited = rateLimit(req, { limit: 20 });
  if (limited) return limited;

  const body = await readJsonBody(req, MAX_ANALYSIS_BODY_BYTES);
  if (!body.ok) return problem(body.status, body.title, body.detail);
  const parsed = AnalysisRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    return problem(422, "Données invalides", parsed.error.issues[0]?.message);
  }

  const { supplier, email, rawEmail, iban, attachment } = parsed.data;
  const request = {
    supplier,
    email: rawEmail?.trim() ? parseRawEmail(rawEmail) : (email ?? { from: "", subject: "", body: "" }),
    ...(iban ? { iban } : {}),
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: PipelineEvent | { type: "error"; message: string }) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        await analyzePayment(request, engineDependencies, {
          ...(attachment ? { attachment } : {}),
          onEvent: send,
        });
      } catch (error) {
        console.error("analysis failed", error);
        send({ type: "error", message: "L'analyse a échoué. Réessayez." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
