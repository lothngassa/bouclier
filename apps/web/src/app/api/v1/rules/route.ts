import { ENGINE_VERSION, ruleCatalog } from "@bouclier/core";

/** GET /api/v1/rules : catalogue public des règles de détection (transparence). */
export function GET(): Response {
  return Response.json(
    { engineVersion: ENGINE_VERSION, rules: ruleCatalog() },
    { headers: { "cache-control": "public, max-age=3600" } },
  );
}
