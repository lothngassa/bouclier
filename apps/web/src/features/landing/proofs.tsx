import { ruleCatalog } from "@bouclier/core";
import { SCENARIO_REQUESTS } from "@bouclier/core/demo";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  ReportIcon,
  SearchIcon,
  SirenIcon,
  SlidersIcon,
} from "@/components/ui/icons";
import { MARKET_FACTS, SOURCES } from "@/content/sources";
import { ExternalIcon, ShieldCheckIcon } from "./icons";
import page from "./landing.module.css";
import styles from "./proofs.module.css";

const REPO = "https://github.com/lothngassa/bouclier";

interface ProofLink {
  readonly href: string;
  readonly label: string;
  /** Lien vers le dépôt GitHub : nouvel onglet, annoncé aux lecteurs d'écran. */
  readonly external?: boolean;
}

interface Proof {
  readonly id: string;
  readonly title: ReactNode;
  readonly text: string;
  readonly Glyph: typeof SlidersIcon;
  readonly links: readonly ProofLink[];
}

function ProofAnchor({ href, label, external }: ProofLink) {
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
        {label}
        <ExternalIcon />
        <span className="sr-only"> (nouvel onglet)</span>
      </a>
    );
  }
  const content = (
    <>
      {label}
      <ArrowRightIcon strokeWidth={2} />
    </>
  );
  // Une ancre de la même page reste un lien simple : le navigateur fait défiler, sans routeur.
  return href.startsWith("#") ? (
    <a href={href} className={styles.link}>
      {content}
    </a>
  ) : (
    <Link href={href} className={styles.link}>
      {content}
    </Link>
  );
}

/**
 * Les preuves de la page publique (#31). Chaque chiffre est lu dans le code au build : le
 * catalogue des règles, les scénarios de démonstration, les indicateurs sourcés. Les autres
 * cartes énoncent un fait sans chiffre et renvoient à sa trace dans le dépôt.
 */
export function Proofs() {
  const rules = ruleCatalog().length;
  const scenarios = Object.keys(SCENARIO_REQUESTS).length;
  const publishers = new Intl.ListFormat("fr", { type: "conjunction" }).format(
    new Set(MARKET_FACTS.map((fact) => SOURCES[fact.source].publisher)),
  );

  const proofs: readonly Proof[] = [
    {
      id: "regles",
      title: (
        <>
          <span className={styles.figure}>{rules}</span> règles de détection
        </>
      ),
      text: "Chacune publiée avec ce qu'elle vérifie et pourquoi, en français, sur le site comme dans l'API.",
      Glyph: SlidersIcon,
      links: [{ href: "/regles", label: "Lire le catalogue" }],
    },
    {
      id: "scenarios",
      title: (
        <>
          <span className={styles.figure}>{scenarios}</span> scénarios à rejouer
        </>
      ),
      text: "Le faux fournisseur, la boîte mail piratée et la vraie facture, dans l'atelier et sans compte. Données fictives, vrai moteur.",
      Glyph: SearchIcon,
      links: [{ href: "/analyser", label: "Ouvrir l'atelier" }],
    },
    {
      id: "sources",
      title: (
        <>
          <span className={styles.figure}>{MARKET_FACTS.length}</span> chiffres du marché sourcés
        </>
      ),
      text: `Chacun renvoie à sa publication : ${publishers}. Un chiffre sans source n'est pas publié.`,
      Glyph: ReportIcon,
      links: [{ href: "#chiffres", label: "Voir les chiffres" }],
    },
    {
      id: "ci",
      title: "Une CI publique à chaque changement",
      text: "Format, lint, types, tests unitaires et de bout en bout, contrôles d'accessibilité (axe), puis CodeQL, gitleaks et audit des dépendances.",
      Glyph: CheckIcon,
      links: [{ href: `${REPO}/actions`, label: "Voir les exécutions", external: true }],
    },
    {
      id: "red-team",
      title: "Une red team contre le moteur",
      text: "Des emails de fraude écrits pour passer sous les règles. Chaque faiblesse trouvée a été corrigée, chaque contournement a désormais son test.",
      Glyph: SirenIcon,
      links: [
        { href: `${REPO}/blob/main/docs/security/red-team.md`, label: "Lire les résultats", external: true },
      ],
    },
    {
      id: "securite",
      title: "Menaces modélisées, dépôt audité",
      text: "Le modèle STRIDE relie chaque menace à sa mesure et à sa preuve. L'audit CybeDefend passe le dépôt aux scanners du partenaire.",
      Glyph: ShieldCheckIcon,
      links: [
        {
          href: `${REPO}/blob/main/docs/security/threat-model.md`,
          label: "Modèle de menaces",
          external: true,
        },
        { href: `${REPO}/blob/main/docs/security/cybedefend.md`, label: "Audit CybeDefend", external: true },
      ],
    },
  ];

  return (
    <section aria-labelledby="preuves" className={page.section}>
      <div className={page.head}>
        <div>
          <p className={page.kicker}>Les preuves</p>
          <h2 id="preuves" className={page.title}>
            Ne nous croyez pas sur parole. Vérifiez.
          </h2>
        </div>
        <p className={page.intro}>
          Le moteur, la démo, les tests et la sécurité du code sont publics. Chaque carte mène à sa preuve,
          sur le site ou dans le dépôt.
        </p>
      </div>
      <ul className={styles.grid}>
        {proofs.map(({ id, title, text, Glyph, links }) => (
          <li key={id} className={styles.card}>
            <span className={styles.icon} aria-hidden="true">
              <Glyph />
            </span>
            <h3 className={styles.title}>{title}</h3>
            <p className={styles.text}>{text}</p>
            <p className={styles.links}>
              {links.map((link) => (
                <ProofAnchor key={link.href} {...link} />
              ))}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
