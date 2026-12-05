import { type DnsFacts, type DomainGrade, gradeDomain } from "@bouclier/core";
import { DNS_FIXTURES, SCENARIO_REQUESTS } from "@bouclier/core/demo";
import { test as base, expect, type Locator, type Page, type Response } from "@playwright/test";

/**
 * Chaque test se présente comme un client distinct. L'API limite le débit par adresse IP
 * (20 analyses par minute et par instance) et tous les tests visent le même serveur : sans cela,
 * l'ordre d'exécution déciderait du résultat. Derrière Vercel, l'en-tête est réécrit par la
 * plateforme : contre la production, la limite réelle s'applique.
 */
export const test = base.extend<{ clientDistinct: void }>({
  clientDistinct: [
    async ({ context }, provide, testInfo) => {
      const address = addressOf(`${testInfo.testId}:${testInfo.retry}`);
      await context.setExtraHTTPHeaders({ "x-forwarded-for": address });
      await provide();
    },
    { auto: true },
  ],
});

export { expect };

/** Adresse du réseau privé 10.0.0.0/8 tirée d'un identifiant de test (FNV-1a sur 24 bits). */
function addressOf(id: string): string {
  let hash = 0x811c9dc5;
  for (const char of id) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193);
  const bits = hash >>> 8;
  return `10.${(bits >>> 16) & 255}.${(bits >>> 8) & 255}.${bits & 255}`;
}

/**
 * Les trois scénarios de la démo, tels que les boutons de l'atelier les nomment, avec le verdict
 * que la démo montre et cite : badge, titre et indice de risque.
 */
export const SCENARIOS = {
  fauxFournisseur: {
    bouton: "Le faux fournisseur",
    requete: SCENARIO_REQUESTS.fakeSupplier,
    verdict: { badge: "STOP", titre: "Ne payez pas.", score: 99 },
  },
  boitePiratee: {
    bouton: "La boîte mail piratée",
    requete: SCENARIO_REQUESTS.hijackedMailbox,
    verdict: { badge: "STOP", titre: "Ne payez pas.", score: 73 },
  },
  vraieFacture: {
    bouton: "La vraie facture",
    requete: SCENARIO_REQUESTS.genuineInvoice,
    verdict: { badge: "Aucun signal", titre: "Aucun signal majeur détecté.", score: 0 },
  },
} as const;

export type Scenario = (typeof SCENARIOS)[keyof typeof SCENARIOS];

/** Phrase que l'atelier annonce aux lecteurs d'écran quand le verdict tombe (role=status). */
export function annonceDuVerdict({ verdict }: Scenario): string {
  return `Verdict : ${verdict.badge}. ${verdict.titre} Indice de risque ${verdict.score} sur 100.`;
}

/**
 * Ouvre l'atelier, charge un scénario et lance l'analyse ; attend l'annonce du verdict, puis
 * rend la section du verdict, nommée par son titre (h2). Le premier clic est rejoué tant que
 * la page n'a pas fini de s'hydrater : un bouton rendu par le serveur ne réagit qu'une fois
 * React branché.
 */
export async function analyser(page: Page, scenario: Scenario): Promise<Locator> {
  await page.goto("/analyser");
  const bouton = page
    .getByRole("group", { name: "Scénarios de démonstration" })
    .getByRole("button", { name: scenario.bouton });
  const nom = page.getByLabel("Nom", { exact: true });
  await expect(async () => {
    await bouton.click();
    await expect(nom).toHaveValue(scenario.requete.supplier.name, { timeout: 1_000 });
  }).toPass();
  await expect(bouton).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Analyser la demande" }).click();
  await expect(page.getByRole("status")).toHaveText(annonceDuVerdict(scenario));
  const verdict = page.getByRole("region", { name: scenario.verdict.titre, exact: true });
  await expect(verdict).toBeVisible();
  return verdict;
}

/**
 * Envoie le formulaire de l'atelier tel quel, sans rien saisir ; rend la réponse de l'API.
 * Un clic avant l'hydratation soumet le formulaire en HTML pur (rechargement, aucun appel à
 * l'API) : il est rejoué jusqu'à ce que l'API réponde.
 */
export async function envoyerDemandeVide(page: Page): Promise<Response> {
  await page.goto("/analyser");
  let reponse: Response | undefined;
  await expect(async () => {
    const attendue = page.waitForResponse((r) => r.url().endsWith("/api/v1/analyses"), { timeout: 2_000 });
    await page.getByRole("button", { name: "Analyser la demande" }).click();
    reponse = await attendue;
  }).toPass();
  if (!reponse) throw new Error("l'API d'analyse n'a pas répondu");
  return reponse;
}

/** Ligne du journal des vérifications produite par une règle publique (BCL-…). */
export function ligneDeRegle(page: Page, ruleId: string): Locator {
  return page
    .getByRole("region", { name: "Journal des vérifications" })
    .getByRole("row")
    .filter({ has: page.getByRole("link", { name: `Règle ${ruleId}, voir sa fiche`, exact: true }) });
}

/**
 * Réponse de GET /api/v1/domains/{domaine} pour un domaine fictif de la démo, calculée par le
 * vrai moteur de notation à partir de ses faits DNS simulés.
 */
export function noteSimulee(domaine: keyof typeof DNS_FIXTURES): DomainGrade & { facts: DnsFacts } {
  const fixture = DNS_FIXTURES[domaine];
  if (!fixture) throw new Error(`${domaine} n'est pas un domaine de la démo`);
  const facts: DnsFacts = { exists: fixture.exists, mx: fixture.mx, spf: fixture.spf, dmarc: fixture.dmarc };
  return { ...gradeDomain(domaine, facts), facts };
}

/**
 * L'API du test de domaine lit le vrai DNS par des résolveurs publics : pour que la CI ne
 * dépende pas d'eux, le navigateur reçoit la réponse fixe. Rend les chemins demandés.
 */
export async function simulerApiDomaine(page: Page, reponse: DomainGrade & { facts: DnsFacts }) {
  const demandes: string[] = [];
  await page.route("**/api/v1/domains/**", async (route) => {
    demandes.push(new URL(route.request().url()).pathname);
    await route.fulfill({ json: reponse });
  });
  return demandes;
}

/** Ouvre le test de domaine, saisit un domaine et attend la réponse de l'API. */
export async function testerDomaine(page: Page, domaine: string): Promise<void> {
  await page.goto("/domaine");
  const champ = page.getByRole("textbox", { name: "Le domaine de vos adresses email" });
  await expect(async () => {
    await champ.fill(domaine);
    const reponse = page.waitForResponse((r) => r.url().includes("/api/v1/domains/"), { timeout: 2_000 });
    await page.getByRole("button", { name: "Tester", exact: true }).click();
    await reponse;
  }).toPass();
}
