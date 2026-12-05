import "server-only";

// Limiteur de débit simple en mémoire (par instance) : protège la clé API
// et les services DNS publics contre l'abus pendant la démo.
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimited(req: Request, limit = 20, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + windowMs });
    if (hits.size > 5000) hits.clear();
    return false;
  }
  entry.count++;
  return entry.count > limit;
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
