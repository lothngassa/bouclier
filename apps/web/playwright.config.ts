import { defineConfig, devices } from "@playwright/test";

/**
 * Tests de bout en bout : les parcours de la démo et l'accessibilité, sur le build de production.
 *
 *   pnpm --filter @bouclier/web build && pnpm test:e2e
 *   E2E_BASE_URL=https://bouclier-jet.vercel.app pnpm test:e2e    (contre un déploiement)
 *
 * Sans E2E_BASE_URL, Playwright démarre lui-même `next start` sur E2E_PORT (3104 par défaut).
 */
const PORT = Number(process.env.E2E_PORT ?? 3104);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    // Les animations finies, axe mesure les contrastes de l'état stable.
    reducedMotion: "reduce",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "ordinateur",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      // Largeur de référence des maquettes téléphone (393 x 852 mesurés, point de rupture 390).
      name: "telephone",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm start --port ${PORT}`,
        url: BASE_URL,
        reuseExistingServer: !CI,
        timeout: 60_000,
      },
});
