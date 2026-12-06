import { TEAM } from "../src/content/team";
import { expect, test } from "./fixtures";

/** Battle : les trois slides de l'équipe (#87). Finale : les huit parties, puis merci (#83). */
const DIAPOSITIVES = 3;
const DIAPOSITIVES_FINALE = 9;

/**
 * Le pitch (/pitch, #79), ouvert depuis l'URL sur l'ordinateur des organisateurs : une diapositive
 * visible à la fois, le clavier et le clic pour avancer, le numéro dans l'URL.
 */
test.describe("pitch", () => {
  test("s'ouvre sur la première diapositive, sans l'en-tête ni le pied du site", async ({ page }) => {
    await page.goto("/pitch");
    await expect(page.getByRole("heading", { level: 1, name: "Bouclier, le pitch" })).toBeAttached();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 2 })).toContainText("Notre RIB a changé");
    await expect(page.locator("[data-slide]")).toHaveCount(DIAPOSITIVES);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page.getByText("01 / 03")).toBeVisible();
  });

  test("les flèches, Début, Fin et le clic changent de diapositive ; l'URL garde le numéro", async ({
    page,
  }) => {
    await page.goto("/pitch");
    const visible = page.locator("[data-slide]:not([hidden])");
    await expect(visible).toHaveAttribute("data-slide", "1");

    await page.keyboard.press("ArrowRight");
    await expect(visible).toHaveAttribute("data-slide", "2");
    await expect(page).toHaveURL(/#2$/);
    await page.keyboard.press("PageDown");
    await expect(visible).toHaveAttribute("data-slide", "3");
    await page.keyboard.press("ArrowLeft");
    await expect(visible).toHaveAttribute("data-slide", "2");
    await page.keyboard.press("End");
    await expect(visible).toHaveAttribute("data-slide", String(DIAPOSITIVES));
    await page.keyboard.press("ArrowRight");
    await expect(visible).toHaveAttribute("data-slide", String(DIAPOSITIVES));
    await page.keyboard.press("Home");
    await expect(visible).toHaveAttribute("data-slide", "1");

    await page.getByRole("button", { name: "Diapositive suivante" }).click();
    await expect(visible).toHaveAttribute("data-slide", "2");
    await page.getByRole("heading", { level: 2 }).click();
    await expect(visible).toHaveAttribute("data-slide", "3");

    // Un rechargement reste sur la diapositive.
    await page.reload();
    await expect(visible).toHaveAttribute("data-slide", "3");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      "Un email peut être authentique, et le paiement frauduleux.",
    );
  });

  test("le logo de Bouclier est sur chaque diapositive, en battle et en finale", async ({ page }) => {
    for (const [chemin, total] of [
      ["/pitch", DIAPOSITIVES],
      ["/pitch/finale", DIAPOSITIVES_FINALE],
    ] as const) {
      await page.goto(chemin);
      await expect(page.locator("[data-slide]")).toHaveCount(total);
      for (let n = 1; n <= total; n++) {
        await page.goto(`${chemin}#${n}`);
        const diapositive = page.locator(`[data-slide="${n}"]`);
        await expect(diapositive).toBeVisible();
        await expect(diapositive.getByRole("link", { name: "Bouclier Proof Engine, accueil" })).toBeVisible();
      }
    }
  });

  test("la version battle s'arrête sur la conclusion et le QR code, sans l'équipe", async ({ page }) => {
    await page.goto(`/pitch#${DIAPOSITIVES}`);
    const fin = page.locator(`[data-slide="${DIAPOSITIVES}"]`);
    await expect(fin.getByRole("heading", { level: 2 })).toHaveText(
      "Un email peut être authentique, et le paiement frauduleux.",
    );
    await expect(fin.getByRole("img", { name: "QR code vers bouclier-jet.vercel.app" })).toBeVisible();
    for (const membre of TEAM) await expect(page.getByText(membre.name, { exact: true })).toHaveCount(0);
  });

  test("la solution du battle donne les trois verdicts, chacun avec son libellé", async ({ page }) => {
    await page.goto("/pitch#2");
    const solution = page.locator('[data-slide="2"]');
    for (const libelle of ["STOP", "À VÉRIFIER", "AUCUN SIGNAL MAJEUR"]) {
      await expect(solution.getByText(libelle, { exact: true })).toBeVisible();
    }
  });

  test("en finale, la diapositive de l'équipe nomme les trois membres et montre le QR code", async ({
    page,
  }) => {
    await page.goto("/pitch/finale#8");
    const equipe = page.locator('[data-slide="8"]');
    await expect(equipe.getByRole("heading", { level: 2 })).toHaveText("En 32 heures, on a déjà fait ça.");
    for (const membre of TEAM) await expect(equipe.getByText(membre.name, { exact: true })).toBeVisible();
    await expect(equipe.getByRole("img", { name: "QR code vers bouclier-jet.vercel.app" })).toBeVisible();
  });

  test("la démo ouvre l'atelier, sans plan de secours à l'écran", async ({ page }) => {
    await page.goto("/pitch/finale#3");
    const demo = page.locator('[data-slide="3"]');
    await expect(demo.getByRole("link", { name: /Ouvrir l'atelier/ })).toHaveAttribute("href", "/analyser");
    await expect(demo).not.toContainText("réseau");
  });
});
