import "server-only";

/**
 * Utilitaires HTTP de l'API publique : erreurs au format RFC 9457 (problem+json) et
 * limitation de débit par adresse IP (fenêtre glissante simple, par instance).
 */

export function problem(status: number, title: string, detail?: string): Response {
  return Response.json(
    { type: "about:blank", title, status, ...(detail ? { detail } : {}) },
    { status, headers: { "content-type": "application/problem+json", "cache-control": "no-store" } },
  );
}

const windows = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(req: Request, { limit = 30, windowMs = 60_000 } = {}): Response | null {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = windows.get(ip);
  if (!entry || entry.resetAt < now) {
    if (windows.size > 10_000) windows.clear();
    windows.set(ip, { count: 1, resetAt: now + windowMs });
    return null;
  }
  entry.count += 1;
  if (entry.count <= limit) return null;
  const response = problem(429, "Trop de requêtes", "Réessayez dans une minute.");
  response.headers.set("retry-after", String(Math.ceil((entry.resetAt - now) / 1000)));
  return response;
}
