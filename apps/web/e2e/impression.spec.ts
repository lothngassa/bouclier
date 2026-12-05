import { SCENARIOS, analyser, expect, test } from "./fixtures";

type FenetreImprimable = Window & { impressions?: number };

/**
 * Impression du rapport : le bouton ouvre l'impression du navigateur, et la feuille imprimée
 * garde le rapport sans le cadre de l'application ni les commandes de l'écran. Seul ce que
 * `main` garantit déjà est vérifié ; la mise en page du papier relève de #15 (après le
 * hackathon).
 */
test.describe("impression du rapport", () => {
  test.skip(({ isMobile }) => isMobile, "l'impression se fait depuis un ordinateur");

  test("le bouton lance l'impression du navigateur", async ({ page }) => {
    await page.addInitScript(() => {
      const fenetre = window as FenetreImprimable;
      fenetre.impressions = 0;
      fenetre.print = () => {
        fenetre.impressions = (fenetre.impressions ?? 0) + 1;
      };
    });
    await analyser(page, SCENARIOS.fauxFournisseur);

    await page.getByRole("button", { name: "Imprimer le rapport" }).click();
    await expect.poll(() => page.evaluate(() => (window as FenetreImprimable).impressions)).toBe(1);
  });

  test("la feuille imprimée garde le rapport, sans le cadre ni les commandes", async ({ page }, testInfo) => {
    const verdict = await analyser(page, SCENARIOS.fauxFournisseur);

    const masques = [
      page.getByRole("navigation", { name: "Navigation principale" }),
      page.getByRole("button", { name: "Modifier la demande" }),
      page.getByRole("button", { name: "Analyser une autre demande" }),
      page.getByRole("button", { name: "Imprimer le rapport" }),
    ];
    const gardes = [
      verdict,
      page.getByRole("article", { name: "Email analysé" }),
      page.getByRole("region", { name: "Que faire maintenant" }),
      page.getByRole("region", { name: "Journal des vérifications" }),
    ];
    // À l'écran, tout est là : les absences constatées ensuite viennent bien de l'impression.
    for (const element of [...masques, ...gardes]) await expect(element.first()).toBeVisible();

    await page.emulateMedia({ media: "print" });
    for (const element of masques) await expect(element).toBeHidden();
    for (const element of gardes) await expect(element).toBeVisible();

    const pdf = await page.pdf({ format: "A4", printBackground: true });
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;
    expect(pages).toBeGreaterThan(0);
    await testInfo.attach(`rapport-${pages}-pages.pdf`, { body: pdf, contentType: "application/pdf" });
  });
});
