import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.ts";

async function siteHeaders() {
  const rules = (await nextConfig.headers?.()) ?? [];
  const rule = rules.find((r) => r.source === "/:path*");
  expect(rule, "aucune règle d'en-têtes ne couvre tout le site").toBeDefined();
  return new Map(rule?.headers.map((h) => [h.key.toLowerCase(), h.value]));
}

describe("en-têtes de sécurité, sur toutes les routes", () => {
  it("interdit l'affichage du site dans un cadre et le reniflage de type", async () => {
    const headers = await siteHeaders();
    expect(headers.get("x-frame-options")).toBe("DENY");
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("strict-transport-security")).toMatch(/max-age=\d{8}/);
  });

  it("pose une CSP qui verrouille l'origine, les cadres, les plugins et les formulaires", async () => {
    const csp = (await siteHeaders()).get("content-security-policy") ?? "";
    const directives = new Map(
      csp.split(";").map((d) => {
        const [name = "", ...values] = d.trim().split(/\s+/);
        return [name, values.join(" ")];
      }),
    );
    expect(directives.get("default-src")).toBe("'self'");
    expect(directives.get("connect-src")).toBe("'self'");
    expect(directives.get("object-src")).toBe("'none'");
    expect(directives.get("frame-ancestors")).toBe("'none'");
    expect(directives.get("base-uri")).toBe("'self'");
    expect(directives.get("form-action")).toBe("'self'");
    // Aucun domaine tiers autorisé, et pas d'eval hors développement.
    expect(csp).not.toMatch(/https?:|\*/);
    expect(directives.get("script-src")).not.toContain("'unsafe-eval'");
  });
});
