import AxeBuilder from "@axe-core/playwright";
import type { Page, TestInfo } from "@playwright/test";
import { SCENARIOS, analyser, expect, noteSimulee, simulerApiDomaine, test, testerDomaine } from "./fixtures";

/**
 * Contrôle axe-core (WCAG 2.2 niveaux A et AA) de chaque page et des états qui comptent pour la
 * démo, en thème clair et en thème sombre, sur ordinateur et sur téléphone. Critère du ticket
 * #28 : zéro violation critique ou sérieuse. Le détail complet, mineures comprises, est joint au
 * rapport de chaque test.
 */
const NORMES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const BLOQUANTES = new Set(["critical", "serious"]);

type Theme = "light" | "dark";
type Appareil = "ordinateur" | "telephone";

interface Etat {
  readonly nom: string;
  readonly ouvrir: (page: Page) => Promise<unknown>;
}

const PAGES = ["/", "/vue-d-ensemble", "/analyser", "/domaine", "/regles", "/urgence", "/design"];

const ETATS: readonly Etat[] = [
  ...PAGES.map((chemin) => ({ nom: chemin, ouvrir: (page: Page) => page.goto(chemin) })),
  { nom: "rapport Stop", ouvrir: (page) => analyser(page, SCENARIOS.fauxFournisseur) },
  { nom: "rapport Aucun signal", ouvrir: (page) => analyser(page, SCENARIOS.vraieFacture) },
  {
    nom: "note de domaine",
    ouvrir: async (page) => {
      const note = noteSimulee("lumen-impresslon.fr");
      await simulerApiDomaine(page, note);
      await testerDomaine(page, "lumen-impresslon.fr");
      await expect(page.getByRole("heading", { level: 2, name: note.headline })).toBeVisible();
    },
  },
];

/** États rendus dans le cadre de l'application (tout sauf la page publique et /design). */
const ECRANS = ETATS.map((e) => e.nom).filter((nom) => nom !== "/" && nom !== "/design");

interface Attente {
  /** Identifiant de la règle axe. */
  readonly regle: string;
  /** Reconnaît l'élément signalé dans son HTML (identification du défaut, pas un sélecteur). */
  readonly element: RegExp;
  readonly etats: readonly string[];
  readonly themes?: readonly Theme[];
  readonly appareils?: readonly Appareil[];
  /** Session et ticket qui possèdent le fichier à corriger. */
  readonly correction: string;
}

/**
 * Violations connues le 5 décembre 2026, en attente de correction par la session qui possède le
 * fichier. Une violation absente de cette liste fait échouer le test ; une violation listée qui a
 * disparu aussi, pour que la liste ne garde que ce qui reste à corriger. #28 se ferme liste vide.
 */
const EN_ATTENTE: readonly Attente[] = [
  {
    regle: "label-content-name-mismatch",
    element: /aria-label="Bouclier, accueil du site"/,
    etats: ECRANS,
    correction: "session A, #11 : lien du logo, le libellé ne contient pas « PROOF ENGINE »",
  },
  {
    regle: "label-content-name-mismatch",
    element: /aria-label="(Le faux fournisseur|La boîte mail piratée|La vraie facture), /,
    etats: ["/vue-d-ensemble"],
    appareils: ["ordinateur"],
    correction: "session A, #11 : lignes des dernières analyses de la Vue d'ensemble",
  },
  {
    regle: "color-contrast",
    element: /aria-current="page" href="\/urgence"/,
    etats: ["/urgence"],
    themes: ["dark"],
    appareils: ["ordinateur"],
    correction: "session A, #11 : lien « J'ai déjà payé » actif, 3,46:1",
  },
  {
    regle: "color-contrast",
    element: /<kbd[^>]*>Ctrl ↵<\/kbd>/,
    etats: ["/analyser", "rapport Stop", "rapport Aucun signal"],
    themes: ["dark"],
    correction: "session F, #14 : « Ctrl ↵ » du bouton Analyser, 3,59:1",
  },
  {
    regle: "color-contrast",
    element: />(Procédure|0\d)<\/(p|span)>/,
    etats: ["rapport Stop", "rapport Aucun signal"],
    themes: ["dark"],
    correction: "session F, #14 : « Procédure » et numéros de « Que faire maintenant », 3,59:1",
  },
  {
    regle: "scrollable-region-focusable",
    element: /overflow-x-auto/,
    etats: ["rapport Stop"],
    appareils: ["telephone"],
    correction: "session F, #14 : « Le domaine sosie, à la loupe » défile sans accès clavier",
  },
  {
    regle: "scrollable-region-focusable",
    element: /overflow-x-auto/,
    etats: ["/"],
    appareils: ["telephone"],
    correction: "session G, #13 : tableau de la page publique, défile sans accès clavier",
  },
];

async function auditer(page: Page, testInfo: TestInfo, etat: string, theme: Theme) {
  const appareil = testInfo.project.name as Appareil;
  const resultats = await new AxeBuilder({ page }).withTags(NORMES).analyze();
  await testInfo.attach("axe.json", {
    body: JSON.stringify(resultats.violations, null, 2),
    contentType: "application/json",
  });

  const attendues = EN_ATTENTE.filter(
    (a) =>
      a.etats.includes(etat) &&
      (a.themes?.includes(theme) ?? true) &&
      (a.appareils?.includes(appareil) ?? true),
  );
  const constatees = new Set<Attente>();
  const nouvelles: string[] = [];
  for (const violation of resultats.violations.filter((v) => BLOQUANTES.has(v.impact ?? ""))) {
    for (const node of violation.nodes) {
      const connue = attendues.find((a) => a.regle === violation.id && a.element.test(node.html));
      if (connue) constatees.add(connue);
      else nouvelles.push(`${violation.impact} ${violation.id} : ${violation.help} (${node.html})`);
    }
  }
  for (const a of constatees) testInfo.annotations.push({ type: "en attente", description: a.correction });

  expect(nouvelles, "violations axe critiques ou sérieuses").toEqual([]);
  const corrigees = attendues.filter((a) => !constatees.has(a)).map((a) => a.correction);
  expect(corrigees, "violations corrigées : retirer ces lignes de EN_ATTENTE").toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`accessibilité, thème ${theme === "light" ? "clair" : "sombre"}`, () => {
    test.use({ colorScheme: theme });

    for (const etat of ETATS) {
      test(etat.nom, async ({ page }, testInfo) => {
        await etat.ouvrir(page);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await auditer(page, testInfo, etat.nom, theme);
      });
    }
  });
}
