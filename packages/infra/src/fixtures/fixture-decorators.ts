import type { DnsFacts, DnsResolver, DomainRegistry } from "@bouclier/core";

/**
 * Décorateurs de démonstration : pour une liste fermée de domaines fictifs, on renvoie des
 * faits simulés (et signalés comme tels à l'écran) ; pour tout autre domaine, l'adaptateur
 * réel est interrogé. La démo reste ainsi reproductible sans jamais accuser un vrai domaine.
 */

export interface DomainFixture extends DnsFacts {
  readonly ageDays: number;
}

export function withDnsFixtures(
  real: DnsResolver,
  fixtures: Readonly<Record<string, DomainFixture>>,
): DnsResolver {
  return {
    inspect: async (domain) => {
      const fixture = fixtures[domain];
      if (!fixture) return real.inspect(domain);
      const { ageDays: _age, ...facts } = fixture;
      return facts;
    },
  };
}

export function withRegistryFixtures(
  real: DomainRegistry,
  fixtures: Readonly<Record<string, DomainFixture>>,
  now: () => Date = () => new Date(),
): DomainRegistry {
  return {
    registeredAt: async (domain) => {
      const fixture = fixtures[domain];
      if (!fixture) return real.registeredAt(domain);
      return new Date(now().getTime() - fixture.ageDays * 86_400_000).toISOString();
    },
  };
}
