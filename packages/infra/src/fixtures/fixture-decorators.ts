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

const DAY_MS = 86_400_000;

/**
 * Un domaine fictif « de N jours » est enregistré à minuit (UTC), N jours avant aujourd'hui.
 * Ancrer la date sur minuit rend l'âge stable : le moteur lit sa propre horloge, parfois
 * quelques millisecondes avant celle-ci, et arrondit à l'entier inférieur ; « maintenant
 * moins N jours » donnait alors parfois N - 1 jours.
 */
export function withRegistryFixtures(
  real: DomainRegistry,
  fixtures: Readonly<Record<string, DomainFixture>>,
  now: () => Date = () => new Date(),
): DomainRegistry {
  return {
    registeredAt: async (domain) => {
      const fixture = fixtures[domain];
      if (!fixture) return real.registeredAt(domain);
      const midnight = Math.floor(now().getTime() / DAY_MS) * DAY_MS;
      return new Date(midnight - fixture.ageDays * DAY_MS).toISOString();
    },
  };
}
