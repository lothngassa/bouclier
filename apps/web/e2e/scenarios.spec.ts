import { NO_GUARANTEE, THRESHOLDS } from "@bouclier/core";
import { SCENARIOS, analyser, expect, ligneDeRegle, test } from "./fixtures";

/**
 * Les trois scénarios de la démo, joués comme au pitch : un clic sur le scénario, un clic sur
 * « Analyser la demande », puis lecture du rapport. Le moteur tourne pour de vrai côté serveur ;
 * seuls les domaines fictifs de la démo reçoivent des faits DNS simulés.
 */
test.describe("atelier d'analyse", () => {
  test("01, le faux fournisseur : arrêté, domaine sosie mis en évidence", async ({ page }) => {
    const verdict = await analyser(page, SCENARIOS.fauxFournisseur);

    await expect(verdict.getByRole("heading", { name: "Stop. Ne payez pas." })).toBeVisible();
    await expect(verdict.getByRole("img", { name: "Verdict : Stop, ne pas payer" })).toBeVisible();
    const score = Number(
      await verdict.getByRole("meter", { name: "Indice de risque" }).getAttribute("aria-valuenow"),
    );
    expect(score).toBeGreaterThanOrEqual(THRESHOLDS.stop);

    await expect(page.getByRole("region", { name: "Le domaine sosie, à la loupe" })).toBeVisible();
    for (const ruleId of ["BCL-SND-001", "BCL-IBAN-002", "BCL-DOM-002", "BCL-MSG-001"]) {
      await expect(ligneDeRegle(page, ruleId), ruleId).toBeVisible();
      await expect(ligneDeRegle(page, ruleId), ruleId).not.toContainText("Vérifié");
    }
  });

  test("02, la boîte mail piratée : arrêtée alors que l'expéditeur est authentique", async ({ page }) => {
    const verdict = await analyser(page, SCENARIOS.boitePiratee);

    await expect(verdict.getByRole("heading", { name: "Stop. Ne payez pas." })).toBeVisible();
    await expect(verdict.getByRole("img", { name: "Verdict : Stop, ne pas payer" })).toBeVisible();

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

    await expect(verdict.getByRole("heading", { name: "Aucun signal majeur détecté." })).toBeVisible();
    await expect(verdict.getByRole("img", { name: "Verdict : Aucun signal, majeur détecté" })).toBeVisible();
    const score = Number(
      await verdict.getByRole("meter", { name: "Indice de risque" }).getAttribute("aria-valuenow"),
    );
    expect(score).toBeLessThan(THRESHOLDS.verify);

    await expect(page.getByRole("region", { name: "Que faire maintenant" })).toContainText(NO_GUARANTEE);
    const lignes = page
      .getByRole("region", { name: "Journal des vérifications" })
      .getByRole("row")
      .filter({ has: page.getByRole("cell") });
    await expect(lignes.first()).toBeVisible();
    for (const ligne of await lignes.all()) await expect(ligne).toContainText("Vérifié");
  });
});
