/**
 * Smoke test de bout en bout contre une instance déployée (ou locale).
 *
 *   node --experimental-strip-types scripts/smoke.ts https://bouclier-jet.vercel.app
 *
 * Vérifie que chaque page répond, que l'API publie son catalogue, et que les trois scénarios
 * de démonstration rendent le verdict attendu à travers le flux NDJSON réel. C'est le contrôle
 * à lancer avant chaque démo : un lien cassé le jour J est éliminatoire.
 */
import { SCENARIO_REQUESTS } from "../packages/core/src/demo/scenarios.ts";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const PAGES = ["/", "/analyser", "/domaine", "/regles", "/urgence"];
const EXPECTED = { fakeSupplier: "stop", hijackedMailbox: "stop", genuineInvoice: "clear" } as const;

let failures = 0;
function check(ok: boolean, label: string, detail = "") {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
}

for (const path of PAGES) {
  const res = await fetch(base + path);
  check(res.ok, `GET ${path}`, String(res.status));
}

const rules = await fetch(`${base}/api/v1/rules`);
const catalog = (await rules.json()) as { rules: unknown[] };
check(rules.ok && catalog.rules.length > 0, "GET /api/v1/rules", `${catalog.rules.length} règles`);

const home = await fetch(`${base}/`);
const csp = home.headers.get("content-security-policy") ?? "";
check(
  csp.includes("frame-ancestors 'none'"),
  "GET / porte une Content-Security-Policy",
  csp ? "" : "absente",
);

const invalid = await fetch(`${base}/api/v1/analyses`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: "{}",
});
check(
  invalid.status === 422 && invalid.headers.get("content-type")?.includes("problem+json") === true,
  "POST /api/v1/analyses rejette une requête invalide en problem+json",
  String(invalid.status),
);

const notJson = await fetch(`${base}/api/v1/analyses`, { method: "POST", body: "{}" });
check(
  notJson.status === 415,
  "POST /api/v1/analyses refuse un corps qui n'est pas du JSON",
  String(notJson.status),
);

for (const [name, expected] of Object.entries(EXPECTED)) {
  const started = performance.now();
  const res = await fetch(`${base}/api/v1/analyses`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(SCENARIO_REQUESTS[name as keyof typeof EXPECTED]),
  });
  const events = (await res.text())
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as { type: string; report?: { verdict: string; score: number } });
  const report = events.find((e) => e.type === "report")?.report;
  const ms = Math.round(performance.now() - started);
  check(
    report?.verdict === expected,
    `scénario ${name} : ${expected}`,
    report
      ? `${report.verdict} ${report.score}/100, ${events.length} événements, ${ms} ms`
      : `HTTP ${res.status}`,
  );
}

console.log(failures ? `\n${failures} échec(s) sur ${base}` : `\nTout est vert sur ${base}`);
process.exit(failures ? 1 : 0);
