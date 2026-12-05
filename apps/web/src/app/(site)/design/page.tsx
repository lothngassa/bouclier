import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { contrastRatio } from "@/design/color-math";
import {
  BRAND_CONSTANTS,
  COLOR_TOKENS,
  CONTRAST_PAIRS,
  THEMES,
  type ThemeName,
  type TokenGroup,
  colorValue,
} from "@/design/tokens";

export const metadata: Metadata = {
  title: "Design system",
  description: "Fondations du design system Bouclier : couleurs, thèmes, typographie.",
  robots: { index: false },
};

const THEME_LABEL: Record<ThemeName, string> = { light: "Mode clair", dark: "Mode sombre" };

const GROUPS: readonly { group: TokenGroup; title: string }[] = [
  { group: "surface", title: "Surfaces" },
  { group: "line", title: "Lignes" },
  { group: "text", title: "Textes" },
  { group: "brand", title: "Bleu selon le thème" },
  { group: "effect", title: "Anneau de score" },
  { group: "verdict", title: "Verdicts" },
];

const cssVar = (name: string) => `var(--${name})`;

function SectionTitle({ index, title, children }: { index: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="font-mono text-xs tracking-[0.18em] text-brand-ink uppercase">{index}</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-fg">{title}</h2>
      </div>
      {children}
    </header>
  );
}

function Swatch({
  name,
  role,
  value,
  source,
}: {
  name: string;
  role: string;
  value: string;
  source: string;
}) {
  return (
    <li className="flex items-center gap-3">
      <span
        className="size-11 shrink-0 rounded-xl border border-line shadow-card"
        style={{ background: cssVar(name) }}
      />
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium text-fg">{role}</span>
        <span className="block font-mono text-[11.5px] text-fg-3">
          --{name} <span className="text-fg-2">{value.toUpperCase()}</span>
        </span>
        <span className="block truncate text-[11px] text-fg-3" title={source}>
          {source}
        </span>
      </span>
    </li>
  );
}

function Pill({ verdict, label }: { verdict: "stop" | "verify" | "clear"; label: string }) {
  return (
    <span
      className="inline-flex h-9 items-center rounded-full px-4 text-[15px] font-semibold"
      style={{ background: cssVar(`verdict-${verdict}-bg`), color: cssVar(`verdict-${verdict}-fg`) }}
    >
      {label}
    </span>
  );
}

function ScoreRing() {
  const ring: CSSProperties = {
    background:
      "conic-gradient(from 210deg, var(--ring-track) 0deg 60deg, var(--ring-from) 60deg, var(--ring-to) 300deg, var(--ring-track) 300deg)",
    mask: "radial-gradient(farthest-side, transparent calc(100% - 14px), #000 calc(100% - 13px))",
  };
  return (
    <div className="relative grid size-32 place-items-center">
      <div className="absolute inset-0 rounded-full" style={ring} />
      <p className="text-center leading-none">
        <span className="block text-4xl font-bold tracking-tight text-fg">99</span>
        <span className="mt-1 block text-sm text-fg-2">/ 100</span>
      </p>
    </div>
  );
}

function ThemePanel({ theme }: { theme: ThemeName }) {
  return (
    <section
      data-theme={theme}
      aria-label={THEME_LABEL[theme]}
      className="rounded-[20px] border border-line bg-canvas p-6 text-fg shadow-card sm:p-8"
    >
      <p className="mb-6 text-lg font-semibold">{THEME_LABEL[theme]}</p>

      <div className="mb-8 grid gap-4">
        <div
          className="flex h-12 items-center gap-3 rounded-2xl px-5 font-medium text-on-brand"
          style={{ background: "var(--gradient-nav)" }}
        >
          Navigation active
        </div>
        <div
          className="flex h-14 items-center justify-center rounded-2xl text-lg font-medium text-on-brand shadow-raised"
          style={{ background: "var(--gradient-button)" }}
        >
          Bouton principal
        </div>
        <div
          className="flex items-center justify-between rounded-2xl border border-line-band px-5 py-4"
          style={{ background: "var(--gradient-band)" }}
        >
          <span>
            <span className="block text-3xl font-bold text-brand-strong">3</span>
            <span className="text-sm text-fg-2">Bandeau des indicateurs</span>
          </span>
          <ScoreRing />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Pill verdict="stop" label="STOP" />
          <Pill verdict="verify" label="À vérifier" />
          <Pill verdict="clear" label="Aucun signal" />
          <a href="#contrastes" className="ml-auto text-[15px] font-medium text-brand-ink">
            Voir tout
          </a>
        </div>
      </div>

      <div className="grid gap-7">
        {GROUPS.map(({ group, title }) => (
          <div key={group}>
            <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-fg-3 uppercase">{title}</p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {COLOR_TOKENS.filter((token) => token.group === group).map((token) => (
                <Swatch
                  key={token.name}
                  name={token.name}
                  role={token.role}
                  value={token[theme]}
                  source={token.source}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

const WEIGHTS = [
  { weight: 700, label: "Titres forts, 700", sample: "Ne payez pas." },
  { weight: 600, label: "Titres, 600", sample: "Demandes récentes" },
  { weight: 500, label: "Boutons et navigation, 500", sample: "Voir le rapport" },
  { weight: 400, label: "Texte courant, 400", sample: "Votre centre de contrôle des paiements" },
] as const;

export default function DesignPage() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <header className="mb-14 flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs tracking-[0.22em] text-brand-ink uppercase">Proof Engine</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-fg sm:text-5xl">
            Design system Bouclier
          </h1>
          <p className="mt-4 text-lg text-fg-2">
            Étape 1, les fondations. Chaque couleur est mesurée sur les pixels des quatre maquettes de
            référence ; les deux thèmes sont affichés côte à côte.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <section className="mb-16">
        <SectionTitle index="01" title="Bleu de marque, identique dans les deux thèmes" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {BRAND_CONSTANTS.map((token) => (
            <li
              key={token.name}
              className="overflow-hidden rounded-2xl border border-line bg-card shadow-card"
            >
              <span className="block h-20" style={{ background: token.value }} />
              <span className="block p-4">
                <span className="block text-sm font-medium text-fg">{token.role}</span>
                <span className="mt-1 block font-mono text-xs text-fg-3">
                  --{token.name} <span className="text-fg-2">{token.value.toUpperCase()}</span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-16">
        <SectionTitle index="02" title="Couleurs des deux thèmes" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {THEMES.map((theme) => (
            <ThemePanel key={theme} theme={theme} />
          ))}
        </div>
      </section>

      <section className="mb-16">
        <SectionTitle index="03" title="Typographie" />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[20px] border border-line bg-card p-8 shadow-card">
            <p className="mb-6 font-mono text-[11px] tracking-[0.16em] text-fg-3 uppercase">
              Geist, police principale
            </p>
            <ul className="grid gap-6">
              {WEIGHTS.map(({ weight, label, sample }) => (
                <li key={weight}>
                  <p
                    className="text-[34px] leading-tight tracking-tight text-fg"
                    style={{ fontWeight: weight }}
                  >
                    {sample}
                  </p>
                  <p className="mt-1 text-sm text-fg-3">{label}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[20px] border border-line bg-card p-8 shadow-card">
            <p className="mb-6 font-mono text-[11px] tracking-[0.16em] text-fg-3 uppercase">
              IBM Plex Mono, valeurs techniques
            </p>
            <dl className="grid gap-5">
              <div>
                <dt className="text-sm text-fg-3">IBAN</dt>
                <dd className="font-mono text-lg text-fg">FR76 3000 6000 0112 3456 7890 189</dd>
              </div>
              <div>
                <dt className="text-sm text-fg-3">Horodatage</dt>
                <dd className="font-mono text-lg text-fg">05/12/2026 18:42:07</dd>
              </div>
              <div>
                <dt className="text-sm text-fg-3">Domaine</dt>
                <dd className="font-mono text-lg text-fg">factures-lumen-impression.fr</dd>
              </div>
            </dl>
            <p className="mt-8 text-sm text-fg-2">
              L&apos;échelle des tailles est calibrée à l&apos;étape 3, en superposant le rendu aux maquettes.
            </p>
          </div>
        </div>
      </section>

      <section className="mb-16">
        <SectionTitle index="04" title="Formes, ombres, mouvement" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Cartes", detail: "rayon 16 px", className: "rounded-card" },
            { title: "Champs et boutons", detail: "rayon 12 px", className: "rounded-control" },
            {
              title: "Ombre de carte",
              detail: "douce, jamais lourde",
              className: "rounded-card shadow-card",
            },
            { title: "Transitions", detail: "180 à 250 ms, courbe douce", className: "rounded-card" },
          ].map((item) => (
            <li key={item.title} className={`border border-line bg-card p-6 ${item.className}`}>
              <p className="font-medium text-fg">{item.title}</p>
              <p className="mt-1 text-sm text-fg-2">{item.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="contrastes">
        <SectionTitle index="05" title="Contrastes mesurés, WCAG 2.2 AA" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {THEMES.map((theme) => (
            <div
              key={theme}
              className="overflow-hidden rounded-[20px] border border-line bg-card shadow-card"
            >
              <p className="border-b border-line px-6 py-4 font-medium text-fg">{THEME_LABEL[theme]}</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-fg-3">
                    <th className="px-6 py-3 font-normal">Usage</th>
                    <th className="px-6 py-3 text-right font-normal whitespace-nowrap">Pire cas</th>
                    <th className="px-6 py-3 text-right font-normal whitespace-nowrap">Seuil</th>
                  </tr>
                </thead>
                <tbody>
                  {CONTRAST_PAIRS.map((pair) => {
                    const fg = colorValue(pair.fg, theme);
                    const worst = Math.min(...pair.bg.map((bg) => contrastRatio(fg, colorValue(bg, theme))));
                    return (
                      <tr key={pair.usage} className="border-t border-line-subtle">
                        <td className="px-6 py-2.5 text-fg-2">{pair.usage}</td>
                        <td className="px-6 py-2.5 text-right font-mono text-fg">
                          {worst.toFixed(2).replace(".", ",")}
                        </td>
                        <td className="px-6 py-2.5 text-right font-mono text-fg-3">
                          {String(pair.min).replace(".", ",")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
