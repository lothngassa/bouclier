import "server-only";
import { DNS_FIXTURES } from "@bouclier/core/demo";
import { createEngineDependencies } from "@bouclier/infra";

/**
 * Racine de composition côté serveur : le seul endroit où l'on choisit les adaptateurs.
 * La clé d'API ne quitte jamais le serveur ; sans elle, le moteur tourne sur ses règles.
 */
export const engineDependencies = createEngineDependencies({
  ...(process.env.ANTHROPIC_API_KEY ? { anthropicApiKey: process.env.ANTHROPIC_API_KEY } : {}),
  demoFixtures: DNS_FIXTURES,
});
