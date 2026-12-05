"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import {
  BankIcon,
  ClockIcon,
  GlobeIcon,
  HomeIcon,
  HomeSolidIcon,
  LayersIcon,
  SearchIcon,
  SirenIcon,
  SlidersIcon,
} from "@/components/ui/icons";
import styles from "./shell.module.css";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface NavEntry {
  readonly label: string;
  /** Libellé court de la barre d'onglets ; absent : l'entrée n'y figure pas. */
  readonly tab?: string;
  /** Absent : écran pas encore livré, affiché sans lien. */
  readonly href?: string;
  /** Autres adresses qui allument l'entrée : le test de domaine est un onglet des Analyses. */
  readonly match?: readonly string[];
  readonly icon: IconComponent;
  readonly activeIcon?: IconComponent;
}

const ENTRIES: readonly NavEntry[] = [
  {
    label: "Vue d’ensemble",
    tab: "Accueil",
    href: "/vue-d-ensemble",
    icon: HomeIcon,
    activeIcon: HomeSolidIcon,
  },
  { label: "Analyses", tab: "Analyses", href: "/analyser", match: ["/domaine"], icon: SearchIcon },
  { label: "Fournisseurs", tab: "Fournis.", icon: LayersIcon },
  { label: "Règles", tab: "Règles", href: "/regles", icon: SlidersIcon },
  { label: "Historique", icon: ClockIcon },
];

const SOON = "Bientôt disponible";

function Entry({
  entry,
  className,
  label,
}: {
  entry: NavEntry;
  className: string | undefined;
  label: string;
}) {
  const pathname = usePathname();
  const active =
    entry.href !== undefined && (pathname === entry.href || (entry.match?.includes(pathname) ?? false));
  const Glyph = active && entry.activeIcon ? entry.activeIcon : entry.icon;
  const content = (
    <>
      <Glyph />
      <span>{label}</span>
    </>
  );
  if (!entry.href) {
    return (
      <span className={className} aria-disabled="true" title={SOON}>
        {content}
        <span className="sr-only"> ({SOON.toLowerCase()})</span>
      </span>
    );
  }
  return (
    <Link href={entry.href} className={className} aria-current={active ? "page" : undefined}>
      {content}
    </Link>
  );
}

export function SideNav() {
  return (
    <nav aria-label="Navigation principale">
      <ul className={styles.nav}>
        {ENTRIES.map((entry) => (
          <li key={entry.label}>
            <Entry entry={entry} className={styles.navItem} label={entry.label} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function TabBar() {
  return (
    <nav aria-label="Navigation principale" className={styles.tabbar}>
      {ENTRIES.filter((entry) => entry.tab).map((entry) => (
        <Entry key={entry.label} entry={entry} className={styles.tab} label={entry.tab ?? entry.label} />
      ))}
    </nav>
  );
}

/** Lien d'urgence du bas de la barre latérale, allumé sur la page qu'il ouvre. */
export function UrgentLink() {
  const active = usePathname() === "/urgence";
  return (
    <Link href="/urgence" className={styles.urgent} aria-current={active ? "page" : undefined}>
      <SirenIcon />
      J’ai déjà payé
    </Link>
  );
}

/** Onglets des Analyses : le paiement et le test de domaine gardent chacun leur adresse. */
const ANALYSES_TABS = [
  { label: "Paiement", href: "/analyser", icon: BankIcon },
  { label: "Domaine", href: "/domaine", icon: GlobeIcon },
] as const;

export function AnalysesTabs() {
  const pathname = usePathname();
  if (!ANALYSES_TABS.some((tab) => tab.href === pathname)) return null;
  return (
    <nav aria-label="Type d’analyse" className={styles.tabs}>
      {ANALYSES_TABS.map(({ label, href, icon: Glyph }) => (
        <Link
          key={href}
          href={href}
          className={styles.tabsItem}
          aria-current={pathname === href ? "page" : undefined}
        >
          <Glyph />
          {label}
        </Link>
      ))}
    </nav>
  );
}
