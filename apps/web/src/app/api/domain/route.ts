import { cleanDomain } from "@/lib/domain";
import { inspectDomain } from "@/lib/dns";
import { gradeDomain } from "@/lib/grade";
import { jsonError, rateLimited } from "@/lib/guard";

export const maxDuration = 30;

export async function GET(req: Request) {
  if (rateLimited(req)) return jsonError("Trop de requêtes, réessayez dans une minute.", 429);
  const raw = new URL(req.url).searchParams.get("d") ?? "";
  const domain = cleanDomain(raw.slice(0, 300));
  if (!domain) return jsonError("Entrez un nom de domaine valide, par exemple monentreprise.fr", 400);

  const facts = await inspectDomain(domain);
  if (facts.errors.length && !facts.exists)
    return jsonError("Vérification DNS impossible pour le moment, réessayez.", 502);
  if (!facts.exists) return jsonError(`Le domaine ${domain} n'existe pas.`, 404);
  return Response.json(gradeDomain(facts));
}
