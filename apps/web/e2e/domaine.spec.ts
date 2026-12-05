import { expect, noteSimulee, simulerApiDomaine, test, testerDomaine } from "./fixtures";

/**
 * Test de domaine. Les deux premiers cas reçoivent une réponse fixe de l'API (le DNS réel
 * dépend de résolveurs publics) ; le refus d'un domaine invalide passe par le vrai serveur,
 * sans appel réseau.
 */
test.describe("test de domaine", () => {
  test("un domaine sans SPF ni DMARC est usurpable, avec ses correctifs à copier", async ({
    page,
    context,
  }) => {
    const note = noteSimulee("lumen-impresslon.fr");
    expect(note.spoofable).toBe(true);
    const demandes = await simulerApiDomaine(page, note);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    await testerDomaine(page, "lumen-impresslon.fr");

    expect(demandes).toContain("/api/v1/domains/lumen-impresslon.fr");
    await expect(page.getByRole("heading", { level: 2, name: note.headline })).toBeVisible();
    const echelle = page.getByRole("list", { name: `Note ${note.grade} sur une échelle de A à F` });
    await expect(echelle.locator('[aria-current="true"]')).toHaveText(note.grade);
    // Exact : l'annonce aux lecteurs d'écran (« … : usurpable par email … ») contient aussi ces mots.
    await expect(page.getByText("Usurpable par email", { exact: true })).toBeVisible();

    const n = note.fixes.length;
    const titre = `${n} correctif${n > 1 ? "s" : ""} à transmettre à votre prestataire`;
    await expect(page.getByRole("heading", { name: titre })).toBeVisible();
    const copier = page.getByRole("button", { name: "Copier la valeur du correctif 1" });
    await copier.click();
    await expect(copier).toHaveText("Copié");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(note.fixes[0]?.record.value);
  });

  test("un domaine protégé n'appelle aucun correctif", async ({ page }) => {
    const note = noteSimulee("lumen-impression.fr");
    expect(note.spoofable).toBe(false);
    await simulerApiDomaine(page, note);

    await testerDomaine(page, "lumen-impression.fr");

    await expect(page.getByRole("heading", { level: 2, name: note.headline })).toBeVisible();
    // Sensible à la casse : la pastille, pas le titre (« … est protégé contre l'usurpation »).
    await expect(page.getByText(/Protégé contre l'usurpation/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Aucun correctif nécessaire" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copier" })).toHaveCount(0);
  });

  test("un domaine invalide est refusé par le serveur avec un exemple", async ({ page }) => {
    await testerDomaine(page, "pas un domaine");

    await expect(page.getByRole("main").getByRole("alert")).toContainText("monentreprise.fr");
  });
});
