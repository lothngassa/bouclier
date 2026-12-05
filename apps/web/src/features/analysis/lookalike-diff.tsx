import { alignStrings } from "./align";

/** Les deux domaines côte à côte, lettre par lettre : l'écart invisible devient évident. */
export function LookalikeDiff({ reference, candidate }: { reference: string; candidate: string }) {
  const pairs = alignStrings(reference, candidate);
  const diffs = pairs.filter((p) => !p.same).length;
  const row = (side: "a" | "b") =>
    pairs.map((p, i) => {
      const ch = p[side];
      return (
        <span
          key={i}
          className={`grid h-9 w-[1.35rem] place-items-center font-mono text-[15px] ${
            p.same
              ? "text-ink-2"
              : side === "b"
                ? "rounded-[3px] bg-stop text-sheet"
                : "rounded-[3px] bg-ink/8 text-ink"
          }`}
        >
          {ch ?? <span className="text-ink-3">∅</span>}
        </span>
      );
    });

  return (
    <section aria-labelledby="lookalike-title" className="sheet rounded-[3px] p-6">
      <h3 id="lookalike-title" className="font-serif text-2xl">
        Le domaine sosie, à la loupe
      </h3>
      <p className="mt-1 text-sm text-ink-3">
        {diffs} caractère{diffs > 1 ? "s" : ""} de différence. Invisible à l&apos;œil nu dans une boîte de
        réception.
      </p>
      <div className="mt-5 overflow-x-auto">
        <div className="inline-grid gap-1.5">
          <div className="flex items-center gap-3">
            <span className="kicker w-28 shrink-0">Vrai fournisseur</span>
            <div className="flex gap-px">{row("a")}</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="kicker w-28 shrink-0 !text-stop">Expéditeur</span>
            <div className="flex gap-px">{row("b")}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
