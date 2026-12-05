import "server-only";
import { analyzePayment, type AnalysisReport, type Category, type Verdict } from "@bouclier/core";
import { fixtureDependencies, SCENARIO_REQUESTS } from "@bouclier/core/demo";

/*
 * Données de la vue d'ensemble.
 *
 * Tant que l'historique local (#43) n'existe pas, l'écran montre les trois scénarios de
 * démonstration du moteur, réellement analysés : score, verdict et constats sont ceux que
 * Bouclier calcule. Seule la courbe sur 30 jours est une série de démonstration, signalée.
 */

type ScenarioId = keyof typeof SCENARIO_REQUESTS;

export interface RequestRow {
  readonly id: ScenarioId;
  readonly name: string;
  readonly icon: "building" | "layers" | "box";
  readonly amount: number;
  readonly verdict: Verdict;
  readonly score: number;
}

export interface CheckLine {
  readonly category: Category;
  readonly label: string;
  readonly alert: boolean;
}

export interface Overview {
  readonly latest: {
    readonly score: number;
    readonly verdict: Verdict;
    readonly alerts: number;
    readonly checks: readonly CheckLine[];
  };
  readonly kpis: { readonly toReview: number; readonly held: number; readonly clear: number };
  readonly rows: readonly RequestRow[];
  readonly trend: { readonly points: readonly number[]; readonly last: number };
}

const SCENARIOS: readonly { id: ScenarioId; name: string; icon: RequestRow["icon"]; invoice: string }[] = [
  { id: "fakeSupplier", name: "Le faux fournisseur", icon: "building", invoice: "F-2026-118" },
  { id: "hijackedMailbox", name: "La boîte mail piratée", icon: "layers", invoice: "F-2026-121" },
  { id: "genuineInvoice", name: "La vraie facture", icon: "box", invoice: "F-2026-121" },
];

const CHECKS: readonly { category: Category; label: string }[] = [
  { category: "iban", label: "Compte bancaire" },
  { category: "sender", label: "Expéditeur" },
  { category: "domain", label: "Domaine" },
  { category: "message", label: "Message" },
];

/** Montant d'une facture tel qu'écrit dans les emails de démonstration (« 48 320,00 € »). */
function invoiceAmounts(): Map<string, number> {
  const amounts = new Map<string, number>();
  for (const request of Object.values(SCENARIO_REQUESTS)) {
    const text = request.email.body;
    const invoice = /F-\d{4}-\d{3}/.exec(text)?.[0];
    const amount = /(\d{1,3}(?:[\s\u00a0\u202f]\d{3})*),(\d{2})\s*€/.exec(text);
    if (invoice && amount?.[1] && amount[2]) {
      amounts.set(invoice, Number(`${amount[1].replace(/\D/g, "")}.${amount[2]}`));
    }
  }
  return amounts;
}

const alertCount = (report: AnalysisReport) => report.findings.filter((f) => f.severity !== "pass").length;

/**
 * Série de démonstration : part quotidienne des demandes sans signal majeur sur 30 jours.
 * Déterministe (même rendu à chaque visite), lissée, en hausse comme une équipe qui apprend.
 */
function demoTrend(): Overview["trend"] {
  const points = Array.from({ length: 30 }, (_, day) => {
    const t = day / 29;
    const base = 0.55 + 0.33 * t;
    const swell = 0.06 * Math.sin(t * Math.PI * 2.2 + 0.4) - 0.03 * Math.sin(t * Math.PI * 5.1);
    return Math.max(0, Math.min(1, base + swell));
  });
  return { points, last: Math.round((points.at(-1) ?? 0) * 100) };
}

/** Exécuté au build sur les scénarios de démonstration, puis mis en cache. */
export async function loadOverview(): Promise<Overview> {
  "use cache";
  const amounts = invoiceAmounts();
  const reports = await Promise.all(
    SCENARIOS.map(async (scenario) => ({
      scenario,
      report: await analyzePayment(SCENARIO_REQUESTS[scenario.id], fixtureDependencies()),
    })),
  );

  const rows: RequestRow[] = reports.map(({ scenario, report }) => ({
    id: scenario.id,
    name: scenario.name,
    icon: scenario.icon,
    amount: amounts.get(scenario.invoice) ?? 0,
    verdict: report.verdict,
    score: report.score,
  }));

  const first = reports[0];
  if (!first) throw new Error("Aucun scénario de démonstration");
  const latest = first.report;

  const flagged = rows.filter((row) => row.verdict !== "clear");
  return {
    latest: {
      score: latest.score,
      verdict: latest.verdict,
      alerts: alertCount(latest),
      checks: CHECKS.map(({ category, label }) => ({
        category,
        label,
        alert: latest.findings.some((f) => f.category === category && f.severity !== "pass"),
      })),
    },
    kpis: {
      toReview: flagged.length,
      held: flagged.reduce((sum, row) => sum + row.amount, 0),
      clear: rows.filter((row) => row.verdict === "clear").reduce((sum, row) => sum + row.amount, 0),
    },
    rows,
    trend: demoTrend(),
  };
}

const EURO = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** « 48 320 € », espaces fines insécables comme dans les maquettes. */
export const formatEuros = (amount: number) => `${EURO.format(amount).replace(/\u202f/g, "\u00a0")}\u00a0€`;
