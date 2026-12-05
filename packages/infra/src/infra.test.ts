import { analyzePayment } from "@bouclier/core";
import { describe, expect, it, vi } from "vitest";
import { DohDnsResolver, parseDmarcPolicy, parseSpfPolicy } from "./dns/doh-resolver.ts";
import { withDnsFixtures, withRegistryFixtures } from "./fixtures/fixture-decorators.ts";
import { createEngineDependencies } from "./index.ts";
import { RdapDomainRegistry } from "./registry/rdap-registry.ts";

const json = (body: unknown, ok = true) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: ok ? 200 : 500 }));

describe("DohDnsResolver", () => {
  it("assemble les faits DNS à partir des réponses JSON", async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.includes("_dmarc"))
        return json({ Status: 0, Answer: [{ type: 16, data: '"v=DMARC1; p=reject"' }] });
      if (url.includes("type=TXT"))
        return json({ Status: 0, Answer: [{ type: 16, data: '"v=spf1 include:x" " -all"' }] });
      if (url.includes("type=MX")) return json({ Status: 0, Answer: [{ type: 15, data: "10 mx.ok.fr." }] });
      return json({ Status: 0, Answer: [{ type: 2, data: "ns1.ok.fr." }] });
    });
    const facts = await new DohDnsResolver({ fetch: fetchMock as unknown as typeof fetch }).inspect("ok.fr");
    expect(facts).toEqual({
      exists: true,
      mx: true,
      spf: { present: true, record: "v=spf1 include:x -all", policy: "strict" },
      dmarc: { present: true, record: "v=DMARC1; p=reject", policy: "reject" },
    });
  });

  it("signale un domaine inexistant (NXDOMAIN)", async () => {
    const fetchMock = vi.fn(() => json({ Status: 3 }));
    const facts = await new DohDnsResolver({ fetch: fetchMock as unknown as typeof fetch }).inspect(
      "nope.fr",
    );
    expect(facts?.exists).toBe(false);
  });

  it("bascule sur le résolveur de secours, puis renvoie null si tout échoue", async () => {
    const fetchMock = vi.fn(() => Promise.reject(new Error("réseau")));
    const resolver = new DohDnsResolver({
      endpoints: ["https://a", "https://b"],
      fetch: fetchMock as unknown as typeof fetch,
    });
    expect(await resolver.inspect("ok.fr")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(8);
  });

  it("refuse un domaine invalide sans appel réseau", async () => {
    const fetchMock = vi.fn();
    expect(
      await new DohDnsResolver({ fetch: fetchMock as unknown as typeof fetch }).inspect("pas un domaine"),
    ).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("politiques SPF et DMARC", () => {
  it.each([
    ["v=spf1 -all", "strict"],
    ["v=spf1 ~all", "soft"],
    ["v=spf1 ?all", "neutral"],
    ["v=spf1 +all", "open"],
    ["v=spf1 include:x", "soft"],
  ] as const)("%s => %s", (record, policy) => {
    expect(parseSpfPolicy(record)).toBe(policy);
  });

  it("lit la politique DMARC", () => {
    expect(parseDmarcPolicy("v=DMARC1; p=quarantine")).toBe("quarantine");
    expect(parseDmarcPolicy("v=DMARC1; p=none")).toBe("none");
    expect(parseDmarcPolicy("v=DMARC1")).toBe("none");
  });
});

describe("RdapDomainRegistry", () => {
  it("lit la date d'enregistrement", async () => {
    const fetchMock = vi.fn(() =>
      json({ events: [{ eventAction: "registration", eventDate: "2015-03-02T10:00:00Z" }] }),
    );
    const registry = new RdapDomainRegistry({ fetch: fetchMock as unknown as typeof fetch });
    expect(await registry.registeredAt("ok.fr")).toBe("2015-03-02T10:00:00.000Z");
  });
  it("renvoie null en cas d'erreur ou de date absente", async () => {
    const failing = new RdapDomainRegistry({ fetch: (() => json({}, false)) as unknown as typeof fetch });
    expect(await failing.registeredAt("ok.fr")).toBeNull();
    const empty = new RdapDomainRegistry({ fetch: (() => json({ events: [] })) as unknown as typeof fetch });
    expect(await empty.registeredAt("ok.fr")).toBeNull();
    expect(await empty.registeredAt("invalide")).toBeNull();
  });
});

describe("fixtures de démonstration", () => {
  const fixture = {
    exists: true,
    mx: true,
    spf: { present: false },
    dmarc: { present: false },
    ageDays: 3,
  } as const;

  it("servent les domaines fictifs sans réseau et délèguent les autres", async () => {
    const real = { inspect: vi.fn(() => Promise.resolve(null)) };
    const dns = withDnsFixtures(real, { "demo.fr": fixture });
    expect((await dns.inspect("demo.fr"))?.exists).toBe(true);
    await dns.inspect("vrai.fr");
    expect(real.inspect).toHaveBeenCalledWith("vrai.fr");

    const now = new Date("2026-12-05T00:00:00Z");
    const registry = withRegistryFixtures(
      { registeredAt: () => Promise.resolve("real") },
      { "demo.fr": fixture },
      () => now,
    );
    expect(await registry.registeredAt("demo.fr")).toBe("2026-12-02T00:00:00.000Z");
    expect(await registry.registeredAt("vrai.fr")).toBe("real");
  });

  it("donnent le même âge quel que soit l'ordre des horloges (#55)", async () => {
    // Le moteur lit son horloge avant celle des fixtures : 5 ms d'écart suffisaient à
    // annoncer « 2 jours » pour un domaine de 3 jours.
    const fixturesNow = new Date("2026-12-05T21:30:00.123Z");
    const registry = withRegistryFixtures(
      { registeredAt: () => Promise.resolve(null) },
      { "demo.fr": fixture },
      () => fixturesNow,
    );
    const report = await analyzePayment(
      {
        supplier: { domain: "demo.fr" },
        email: { from: "compta@demo.fr", subject: "Facture", body: "Bonjour" },
      },
      {
        dns: withDnsFixtures({ inspect: () => Promise.resolve(null) }, { "demo.fr": fixture }),
        registry,
        clock: { now: () => new Date(fixturesNow.getTime() - 5) },
      },
    );
    expect(report.findings.find((f) => f.ruleId === "BCL-DOM-002")?.title).toBe(
      "Domaine créé il y a 3 jours",
    );
    expect(report.domain?.registeredAt).toBe("2026-12-02T00:00:00.000Z");
  });

  it("la racine de composition active l'IA seulement avec une clé", () => {
    expect(createEngineDependencies().reviewer).toBeUndefined();
    expect(createEngineDependencies({ anthropicApiKey: "test" }).reviewer).toBeDefined();
    expect(createEngineDependencies({ demoFixtures: { "demo.fr": fixture } }).isSimulated?.("demo.fr")).toBe(
      true,
    );
  });
});
