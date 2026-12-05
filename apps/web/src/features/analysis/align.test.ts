import { describe, expect, it } from "vitest";
import { alignStrings } from "./align.ts";

describe("alignStrings", () => {
  it("repère une substitution", () => {
    const pairs = alignStrings("lumen-impression.fr", "lumen-impresslon.fr");
    expect(pairs.filter((p) => !p.same)).toEqual([{ a: "i", b: "l", same: false }]);
  });
  it("repère ajouts et suppressions", () => {
    expect(alignStrings("abc", "abxc").filter((p) => !p.same)).toEqual([{ a: null, b: "x", same: false }]);
    expect(alignStrings("abc", "ac").filter((p) => !p.same)).toEqual([{ a: "b", b: null, same: false }]);
  });
});
