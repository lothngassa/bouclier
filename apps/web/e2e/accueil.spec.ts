import { ruleCatalog } from "@bouclier/core";
import { SCENARIO_REQUESTS } from "@bouclier/core/demo";
import { MARKET_FACTS } from "../src/content/sources";
import { TEAM } from "../src/content/team";
import { expect, test } from "./fixtures";

const DEPOT = "https://github.com/lothngassa/bouclier";

/**
 * La page publique (#31), seul lien remis au jury : la vidéo de démo, les preuves et l'équipe
 * s'ajoutent au récit de l'accueil, sans compte. Les chiffres attendus sont lus dans le code,
 * comme la page les lit au build.
 */
test.describe("page publique", () => {
  test("les sections suivent le récit : démo, marché, angle mort, lectures, preuves, équipe", async ({
    page,
  }) => {
    await page.goto("/");
    const titres = await page
      .locator("main h2[id]")
      .evaluateAll((elements) => elements.map((element) => element.id));
    const attendus = ["demo", "chiffres", "angle-mort", "lecture", "preuves", "equipe"];
    expect(titres.filter((id) => attendus.includes(id))).toEqual(attendus);
  });

  test("la vidéo de démo se lance à la demande, sans le son, sous-titres en option", async ({ page }) => {
    await page.goto("/");
    const demo = page.getByRole("region", { name: "La démo en deux minutes." });
    const lecteur = demo.getByRole("figure", {
      name: "Lecture sans le son : les sous-titres sont dans l'image.",
    });
    const video = lecteur.locator("video");

    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute("muted", "");
    await expect(video).toHaveJSProperty("muted", true);
    await expect(video).toHaveAttribute("playsinline", "");
    await expect(video).toHaveAttribute("controls", "");
    await expect(video).not.toHaveAttribute("autoplay");
    await expect(video).toHaveAttribute("preload", "metadata");
    await expect(video).toHaveAttribute("poster", "/video/bouclier-demo-affiche.jpg");
    await expect(video.locator("source")).toHaveAttribute("src", "/video/bouclier-demo.mp4");

    // Les sous-titres sont incrustés dans l'image : la piste existe, mais n'est pas activée d'office.
    const piste = video.locator('track[kind="captions"]');
    await expect(piste).toHaveAttribute("src", "/video/bouclier-demo.vtt");
    await expect(piste).toHaveAttribute("srclang", "fr");
    await expect(piste).toHaveAttribute("label", "Français");
    await expect(piste).not.toHaveAttribute("default");
  });

  test("/#demo mène au titre de la vidéo", async ({ page }) => {
    await page.goto("/#demo");
    await expect(page.getByRole("heading", { level: 2, name: "La démo en deux minutes." })).toBeInViewport();
  });

  test("les preuves citent les chiffres du code et renvoient à leur source", async ({ page }) => {
    await page.goto("/");
    const preuves = page.getByRole("region", { name: "Ne nous croyez pas sur parole. Vérifiez." });

    for (const titre of [
      `${ruleCatalog().length} règles de détection`,
      `${Object.keys(SCENARIO_REQUESTS).length} scénarios à rejouer`,
      `${MARKET_FACTS.length} chiffres du marché sourcés`,
      "Une CI publique à chaque changement",
      "Une red team contre le moteur",
      "Menaces modélisées, dépôt audité",
    ]) {
      await expect(preuves.getByRole("heading", { level: 3, name: titre }), titre).toBeVisible();
    }

    const liens: readonly [string, string][] = [
      ["Lire le catalogue", "/regles"],
      ["Ouvrir l'atelier", "/analyser"],
      ["Voir les chiffres", "#chiffres"],
      ["Voir les exécutions (nouvel onglet)", `${DEPOT}/actions`],
      ["Lire les résultats (nouvel onglet)", `${DEPOT}/blob/main/docs/security/red-team.md`],
      ["Modèle de menaces (nouvel onglet)", `${DEPOT}/blob/main/docs/security/threat-model.md`],
      ["Audit CybeDefend (nouvel onglet)", `${DEPOT}/blob/main/docs/security/cybedefend.md`],
    ];
    for (const [nom, cible] of liens) {
      await expect(preuves.getByRole("link", { name: nom, exact: true }), nom).toHaveAttribute("href", cible);
    }
    const ci = preuves.getByRole("link", { name: "Voir les exécutions (nouvel onglet)" });
    await expect(ci).toHaveAttribute("target", "_blank");
    await expect(ci).toHaveAttribute("rel", /noreferrer/);
  });

  test("l'équipe montre ses trois membres et renvoie au code source", async ({ page }) => {
    await page.goto("/");
    const equipe = page.getByRole("region", { name: "Une équipe, chaque étape vérifiable." });

    for (const membre of TEAM) {
      const carte = equipe.getByRole("listitem").filter({
        has: page.getByRole("heading", { level: 3, name: membre.name }),
      });
      await expect(carte, membre.name).toBeVisible();
      if (membre.role) await expect(carte.getByText(membre.role, { exact: true })).toBeVisible();
      // Le profil GitHub n'apparaît que sur la carte du membre qui en a un.
      await expect(carte.getByRole("link", { name: "Profil GitHub (nouvel onglet)" })).toHaveCount(
        membre.github ? 1 : 0,
      );
    }
    await expect(equipe.getByRole("link", { name: "Profil GitHub (nouvel onglet)" })).toHaveAttribute(
      "href",
      "https://github.com/lothngassa",
    );
    await expect(equipe.getByText(/seul/)).toHaveCount(0);
    await expect(
      equipe.getByRole("link", { name: "Code source (nouvel onglet)", exact: true }),
    ).toHaveAttribute("href", DEPOT);
  });
});
