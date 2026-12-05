import { SourceNote } from "@/components/ui/source-note";
import { cn } from "@/lib/cn";

type Cover = "yes" | "partial" | "no";

const MARK: Record<Cover, { glyph: string; label: string; className: string }> = {
  yes: { glyph: "✓", label: "Couvert", className: "text-clear" },
  partial: { glyph: "◐", label: "Partiel", className: "text-verify" },
  no: { glyph: "✕", label: "Non couvert", className: "text-stop" },
};

const COLUMNS = [
  "Vérification du bénéficiaire par la banque",
  "Rappeler le numéro de l'email",
  "Bouclier",
] as const;

const ROWS: readonly { scenario: string; cells: readonly [Cover, string][] }[] = [
  {
    scenario: "Domaine sosie, compte ouvert au nom du fraudeur",
    cells: [
      ["partial", "Alerte sur le nom, que l'on peut ignorer"],
      ["no", "Vous appelez le fraudeur"],
      ["yes", "Adresse sosie et domaine créé récemment"],
    ],
  },
  {
    scenario: "Messagerie du vrai fournisseur piratée",
    cells: [
      ["partial", "« Correspondance approchante » si le nom est proche"],
      ["no", "Le numéro vient du fil piraté"],
      ["yes", "RIB différent de votre référentiel, banque changée"],
    ],
  },
  {
    scenario: "Virement international ou hors zone euro",
    cells: [
      ["no", "Hors du périmètre réglementaire"],
      ["no", "Même faille"],
      ["yes", "Pays du compte comparé à celui du fournisseur"],
    ],
  },
  {
    scenario: "Lecture de l'email avant le paiement",
    cells: [
      ["no", "Contrôle au moment de payer, sans l'email"],
      ["partial", "Dépend de la vigilance de chacun"],
      ["yes", "Expéditeur, domaine, RIB et message lus ensemble"],
    ],
  },
];

/**
 * Depuis octobre 2025, les banques vérifient le nom du bénéficiaire. C'est utile, mais cela ne lit
 * ni l'email ni le domaine : le tableau montre où passe la fraude, ligne par ligne.
 */
export function BlindSpot() {
  return (
    <section aria-labelledby="angle-mort" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] lg:items-end">
        <div>
          <p className="kicker">L&apos;angle mort</p>
          <h2 id="angle-mort" className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
            Votre banque vérifie le nom. Personne ne lit l&apos;email.
          </h2>
        </div>
        <p className="text-[15.5px] leading-relaxed text-ink-2">
          La vérification du bénéficiaire, obligatoire depuis le 9 octobre 2025, compare le nom saisi au
          titulaire du compte. Elle ne voit pas le domaine sosie, ni la messagerie piratée, et ne couvre pas
          les virements hors zone euro. <SourceNote id="osmp" />
        </p>
      </div>

      <div className="mt-12 overflow-x-auto">
        <table className="w-full min-w-[46rem] border-collapse text-left">
          <caption className="sr-only">
            Couverture des scénarios de fraude par méthode de vérification
          </caption>
          <thead>
            <tr className="border-b border-ink">
              <th scope="col" className="w-[28%] py-3 pr-4 align-bottom">
                <span className="kicker">Scénario</span>
              </th>
              {COLUMNS.map((col) => (
                <th
                  key={col}
                  scope="col"
                  className={cn(
                    "px-4 py-3 align-bottom text-[13px] font-medium",
                    col === "Bouclier" ? "bg-ink text-sheet" : "text-ink-2",
                  )}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.scenario} className="border-b border-rule">
                <th scope="row" className="py-4 pr-4 text-[14.5px] font-medium">
                  {row.scenario}
                </th>
                {row.cells.map(([cover, text], i) => (
                  <td key={i} className={cn("px-4 py-4 align-top", i === 2 && "bg-sheet")}>
                    <span
                      className={cn(
                        "flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wide uppercase",
                        MARK[cover].className,
                      )}
                    >
                      <span aria-hidden>{MARK[cover].glyph}</span>
                      {MARK[cover].label}
                    </span>
                    <span className="mt-1 block text-[13.5px] text-ink-2">{text}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
