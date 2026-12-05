import styles from "./blind-spot.module.css";
import { CoveredIcon, NotCoveredIcon } from "./icons";
import page from "./landing.module.css";
import { SourceLink } from "./source-link";

type Cover = "yes" | "partial" | "no";

const MARK: Record<Cover, { label: string; Glyph?: typeof CoveredIcon }> = {
  yes: { label: "Couvert", Glyph: CoveredIcon },
  partial: { label: "Partiel" },
  no: { label: "Non couvert", Glyph: NotCoveredIcon },
};

const COLUMNS = [
  "Vérification du bénéficiaire par la banque",
  "Rappeler le numéro de l'email",
  "Bouclier",
] as const;

/** Libellé court de chaque colonne, repris dans les cartes du téléphone. */
const SHORT = ["Vérification du bénéficiaire", "Rappeler le numéro de l'email", "Bouclier"] as const;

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

function Mark({ cover }: Readonly<{ cover: Cover }>) {
  const { label, Glyph } = MARK[cover];
  return (
    <span className={styles.mark} data-cover={cover}>
      <span className={styles.dot} aria-hidden="true">
        {Glyph && <Glyph />}
      </span>
      {label}
    </span>
  );
}

/**
 * Depuis octobre 2025, les banques vérifient le nom du bénéficiaire. C'est utile, mais cela ne lit
 * ni l'email ni le domaine : le tableau montre où passe la fraude, ligne par ligne.
 *
 * Sur téléphone, les cellules passent en blocs : les rôles ARIA explicites gardent la structure
 * du tableau pour les lecteurs d'écran, que certains navigateurs perdent avec display: block.
 */
export function BlindSpot() {
  return (
    <section aria-labelledby="angle-mort" className={page.section}>
      <div className={page.head}>
        <div>
          <p className={page.kicker}>L&apos;angle mort</p>
          <h2 id="angle-mort" className={page.title}>
            Votre banque vérifie le nom. Personne ne lit l&apos;email.
          </h2>
        </div>
        <p className={page.intro}>
          La vérification du bénéficiaire, obligatoire depuis le 9 octobre 2025, compare le nom saisi au
          titulaire du compte. Elle ne voit pas le domaine sosie, ni la messagerie piratée, et ne couvre pas
          les virements hors zone euro. <SourceLink id="osmp" />
        </p>
      </div>

      <div className={styles.cover}>
        <table role="table" className={styles.table}>
          <caption className="sr-only">
            Couverture des scénarios de fraude par méthode de vérification
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Scénario
              </th>
              {COLUMNS.map((col, i) => (
                <th key={col} role="columnheader" scope="col" className={i === 2 ? styles.us : undefined}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {ROWS.map((row) => (
              <tr key={row.scenario} role="row">
                <th role="rowheader" scope="row">
                  {row.scenario}
                </th>
                {row.cells.map(([cover, text], i) => (
                  <td key={SHORT[i]} role="cell" className={i === 2 ? styles.us : undefined}>
                    <span className={styles.colLabel} aria-hidden="true">
                      {SHORT[i]}
                    </span>
                    <Mark cover={cover} />
                    <span className={styles.text}>{text}</span>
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
