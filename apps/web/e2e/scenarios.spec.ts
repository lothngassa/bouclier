import { NO_GUARANTEE } from "@bouclier/core";
import type { Locator } from "@playwright/test";
import {
  SCENARIOS,
  type Scenario,
  analyser,
  envoyerDemandeVide,
  expect,
  ligneDeRegle,
  test,
} from "./fixtures";

/**
 * Les trois scénarios de la démo, joués comme au pitch : un clic sur le scénario, un clic sur
 * « Analyser la demande », puis lecture du rapport. Le moteur tourne pour de vrai côté serveur ;
 * seuls les domaines fictifs de la démo reçoivent des faits DNS simulés.
 */
test.describe("atelier d'analyse", () => {
  test("01, le faux fournisseur : arrêté, domaine sosie mis en évidence", async ({ page }) => {
    const verdict = await analyser(page, SCENARIOS.fauxFournisseur);

    await verdictAttendu(verdict, SCENARIOS.fauxFournisseur);
    await expect(page.getByRole("region", { name: "Le domaine sosie, à la loupe" })).toBeVisible();
    for (const ruleId of ["BCL-SND-001", "BCL-IBAN-002", "BCL-DOM-002", "BCL-MSG-001"]) {
      await expect(ligneDeRegle(page, ruleId), ruleId).toBeVisible();
      await expect(ligneDeRegle(page, ruleId), ruleId).not.toContainText("Vérifié");
    }
  });

  test("02, la boîte mail piratée : arrêtée alors que l'expéditeur est authentique", async ({ page }) => {
    const verdict = await analyser(page, SCENARIOS.boitePiratee);

    await verdictAttendu(verdict, SCENARIOS.boitePiratee);
    // L'angle mort des banques : le domaine est le bon, seul le RIB a changé.
    await expect(ligneDeRegle(page, "BCL-SND-001")).toContainText("Vérifié");
    await expect(page.getByRole("region", { name: "Le domaine sosie, à la loupe" })).toHaveCount(0);
    for (const ruleId of ["BCL-IBAN-002", "BCL-IBAN-004"]) {
      await expect(ligneDeRegle(page, ruleId), ruleId).toBeVisible();
      await expect(ligneDeRegle(page, ruleId), ruleId).not.toContainText("Vérifié");
    }
  });

  test("03, la vraie facture : aucun signal, jamais présenté comme une garantie", async ({ page }) => {
    const verdict = await analyser(page, SCENARIOS.vraieFacture);

    await verdictAttendu(verdict, SCENARIOS.vraieFacture);
    await expect(verdict).toContainText(NO_GUARANTEE);
    await expect(page.getByRole("region", { name: "Que faire maintenant" })).toContainText(NO_GUARANTEE);
    const lignes = page
      .getByRole("region", { name: "Journal des vérifications" })
      .getByRole("row")
      .filter({ has: page.getByRole("cell") });
    await expect(lignes.first()).toBeVisible();
    for (const ligne of await lignes.all()) await expect(ligne).toContainText("Vérifié");
  });

  test("une demande vide est refusée par le serveur, sans verdict (#53)", async ({ page }) => {
    const reponse = await envoyerDemandeVide(page);

    expect(reponse.status()).toBe(422);
    await expect(
      page.getByRole("form", { name: "Demande de paiement à analyser" }).getByRole("alert"),
    ).toHaveText("Fournissez au moins l'email reçu, l'email original, un IBAN ou une facture.");
    await expect(page.getByRole("status")).toHaveText("");
    await expect(page.getByRole("img", { name: /^Score de risque/ })).toHaveCount(0);
    for (const titre of ["Ne payez pas.", "Vérifiez avant de payer.", "Aucun signal majeur détecté."]) {
      await expect(page.getByRole("heading", { name: titre }), titre).toHaveCount(0);
    }
  });
});

/** Le verdict tel que la démo le montre : titre, badge, anneau, urgence, puis la marche à suivre. */
async function verdictAttendu(verdict: Locator, { verdict: attendu }: Scenario) {
  await expect(verdict.getByRole("heading", { level: 2, name: attendu.titre, exact: true })).toBeVisible();
  await expect(verdict.getByText(attendu.badge, { exact: true })).toBeVisible();
  await expect(
    verdict.getByRole("img", { name: `Score de risque : ${attendu.score} sur 100` }),
  ).toBeVisible();
  // La procédure d'urgence accompagne chaque STOP, jamais un résultat sans signal.
  const urgence = verdict.getByRole("link", { name: /Procédure d'urgence/ });
  if (attendu.badge === "STOP") await expect(urgence).toHaveAttribute("href", "/urgence");
  else await expect(urgence).toHaveCount(0);
  await expect(verdict.page().getByRole("region", { name: "Que faire maintenant" })).toBeVisible();
}
