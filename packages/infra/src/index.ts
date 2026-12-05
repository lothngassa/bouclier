/**
 * @bouclier/infra : adaptateurs concrets des ports du moteur, et racine de composition.
 */
import type { EngineDependencies } from "@bouclier/core";
import { ClaudeMessageReviewer } from "./ai/claude-reviewer.ts";
import { DohDnsResolver } from "./dns/doh-resolver.ts";
import { type DomainFixture, withDnsFixtures, withRegistryFixtures } from "./fixtures/fixture-decorators.ts";
import { RdapDomainRegistry } from "./registry/rdap-registry.ts";

export { ClaudeMessageReviewer, REVIEW_MODEL } from "./ai/claude-reviewer.ts";
export { DohDnsResolver, parseDmarcPolicy, parseSpfPolicy } from "./dns/doh-resolver.ts";
export { RdapDomainRegistry } from "./registry/rdap-registry.ts";
export { withDnsFixtures, withRegistryFixtures, type DomainFixture } from "./fixtures/fixture-decorators.ts";

export interface InfraConfig {
  /** Clé de l'API Claude. Absente : le moteur fonctionne avec ses règles de repli. */
  readonly anthropicApiKey?: string;
  /** Domaines fictifs de la démonstration, servis sans appel réseau. */
  readonly demoFixtures?: Readonly<Record<string, DomainFixture>>;
}

export function createEngineDependencies(config: InfraConfig = {}): EngineDependencies {
  const fixtures = config.demoFixtures ?? {};
  const dns = withDnsFixtures(new DohDnsResolver(), fixtures);
  const registry = withRegistryFixtures(new RdapDomainRegistry(), fixtures);
  return {
    dns,
    registry,
    isSimulated: (domain) => domain in fixtures,
    ...(config.anthropicApiKey
      ? { reviewer: new ClaudeMessageReviewer({ apiKey: config.anthropicApiKey }) }
      : {}),
  };
}
