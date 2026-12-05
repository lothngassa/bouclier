import { describe, expect, it } from "vitest";
import type { DnsFacts } from "../model/types.ts";
import { gradeDomain, gradeFromScore } from "./grade.ts";

const facts = (spf: DnsFacts["spf"], dmarc: DnsFacts["dmarc"]): DnsFacts => ({
  exists: true,
  mx: true,
  spf,
  dmarc,
});

describe("gradeDomain", () => {
  it("donne A à un domaine en SPF strict et DMARC reject", () => {
    const g = gradeDomain(
      "ok.fr",
      facts({ present: true, policy: "strict" }, { present: true, policy: "reject" }),
    );
    expect(g).toMatchObject({ grade: "A", spoofable: false, fixes: [] });
  });

  it("donne F sans SPF ni DMARC, avec les deux correctifs", () => {
    const g = gradeDomain("nu.fr", facts({ present: false }, { present: false }));
    expect(g.grade).toBe("F");
    expect(g.spoofable).toBe(true);
    expect(g.fixes.map((f) => f.record.host)).toEqual(["nu.fr", "_dmarc.nu.fr"]);
  });

  it("propose de durcir un SPF ouvert et un DMARC en observation", () => {
    const g = gradeDomain(
      "mou.fr",
      facts(
        { present: true, policy: "open", record: "v=spf1 a mx +all" },
        { present: true, policy: "none", record: "v=DMARC1; p=none" },
      ),
    );
    expect(g.fixes.map((f) => f.record.value)).toEqual(["v=spf1 a mx -all", "v=DMARC1; p=quarantine"]);
  });

  it("tolère SPF souple et DMARC en quarantaine", () => {
    const g = gradeDomain(
      "bien.fr",
      facts({ present: true, policy: "soft" }, { present: true, policy: "quarantine" }),
    );
    expect(g.grade).toBe("A");
  });
});

describe("gradeFromScore", () => {
  it.each([
    [95, "A"],
    [80, "B"],
    [65, "C"],
    [50, "D"],
    [35, "E"],
    [10, "F"],
  ] as const)("%i => %s", (s, g) => {
    expect(gradeFromScore(s)).toBe(g);
  });
});
