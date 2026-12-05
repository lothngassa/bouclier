import { gradeDomain, toDomain } from "@bouclier/core";
import { DohDnsResolver } from "@bouclier/infra";
import { problem, rateLimit } from "@/server/http";
import { decodeSegment } from "@/server/request-guards";

export const maxDuration = 30;

const resolver = new DohDnsResolver();

/** GET /api/v1/domains/{domain} : note d'usurpabilité (A à F) et correctifs DNS. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ domain: string }> },
): Promise<Response> {
  const limited = rateLimit(req, { limit: 30 });
  if (limited) return limited;

  const { domain: raw } = await params;
  const decoded = decodeSegment(raw);
  const domain = decoded === null ? null : toDomain(decoded.slice(0, 300));
  if (!domain) return problem(422, "Domaine invalide", "Exemple attendu : monentreprise.fr");

  const facts = await resolver.inspect(domain);
  if (!facts) return problem(502, "DNS injoignable", "Les résolveurs publics n'ont pas répondu. Réessayez.");
  if (!facts.exists) return problem(404, "Domaine inexistant", `${domain} n'est enregistré nulle part.`);

  return Response.json(
    { ...gradeDomain(domain, facts), facts },
    { headers: { "cache-control": "public, max-age=300" } },
  );
}
