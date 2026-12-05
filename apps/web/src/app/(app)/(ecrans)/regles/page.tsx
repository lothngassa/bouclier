import type { Category } from "@bouclier/core";
import { AI_RISK_CAP, ENGINE_VERSION, ruleCatalog, THRESHOLDS } from "@bouclier/core";
import type { Metadata } from "next";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { RuleFocus } from "./rule-focus";

export const metadata: Metadata = {
  title: "Catalogue des règles",
  description:
    "Chaque règle de détection de Bouclier, ce qu'elle vérifie et pourquoi. Le moteur n'a rien de secret.",
};

const CATEGORY: Record<Category, { title: string; lede: string }> = {
  iban: {
    title: "Compte bancaire",
    lede: "Le RIB demandé est-il valide, et est-ce bien celui du fournisseur ?",
  },
  sender: { title: "Expéditeur", lede: "L'email vient-il vraiment de l'adresse habituelle du fournisseur ?" },
  domain: { title: "Domaine", lede: "Le nom de domaine existe-t-il depuis longtemps, et est-il protégé ?" },
  message: { title: "Message", lede: "Le texte emploie-t-il les leviers de manipulation des fraudeurs ?" },
};

const STAGE_LABEL = {
  local: "Analyse locale",
  domain: "Requête DNS et RDAP",
  message: "Lecture du texte",
} as const;

export default function ReglesPage() {
  const rules = ruleCatalog();
  const groups = (Object.keys(CATEGORY) as Category[]).map((category) => ({
    category,
    rules: rules.filter((r) => r.category === category),
  }));

  return (
    <div>
      <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:items-end">
        <div>
          <p className="kicker">Transparence</p>
          <h1 className="mt-3 max-w-3xl">{rules.length} règles, aucune boîte noire.</h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
            Le verdict de Bouclier vient de règles déterministes, lisibles et testées. Chacune a un
            identifiant stable, cité dans chaque rapport. L&apos;IA relit le message, mais ne décide pas.
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-md border border-rule bg-rule text-center">
          {[
            ["Stop", `≥ ${THRESHOLDS.stop}`],
            ["À vérifier", `≥ ${THRESHOLDS.verify}`],
            ["Part IA max", `${AI_RISK_CAP * 100} %`],
          ].map(([label, value]) => (
            <div key={label} className="bg-sheet px-3 py-4">
              <dt className="kicker">{label}</dt>
              <dd className="mt-1 font-mono text-xl">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <nav aria-label="Catégories" className="mt-12 flex flex-wrap gap-2 border-b border-rule pb-4">
        {groups.map(({ category, rules: list }) => (
          <a
            key={category}
            href={`#${category}`}
            className="rounded-full border border-rule px-3.5 py-1.5 text-[13px] text-ink-2 hover:border-ink hover:text-ink"
          >
            {CATEGORY[category].title} <span className="font-mono text-ink-3">{list.length}</span>
          </a>
        ))}
        <a
          href="/api/v1/rules"
          className="ml-auto self-center font-mono text-[12px] text-ink-3 hover:text-accent"
        >
          GET /api/v1/rules
        </a>
      </nav>

      {groups.map(({ category, rules: list }) => (
        <section
          key={category}
          id={category}
          aria-labelledby={`${category}-title`}
          className="scroll-mt-20 pt-14"
        >
          <div className="grid gap-2 md:grid-cols-[16rem_1fr]">
            <h2 id={`${category}-title`} className="font-serif text-3xl">
              {CATEGORY[category].title}
            </h2>
            <p className="self-end text-[14.5px] text-ink-3">{CATEGORY[category].lede}</p>
          </div>
          <div className="mt-6 divide-y divide-rule border-y border-rule">
            {list.map((rule) => (
              <article
                key={rule.id}
                id={rule.id}
                className="grid scroll-mt-20 gap-x-8 gap-y-3 py-6 data-focused:-mx-4 data-focused:rounded-xl data-focused:bg-brand-tint data-focused:px-4 data-focused:ring-2 data-focused:ring-brand md:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1fr)]"
              >
                <header className="space-y-2">
                  <p className="font-mono text-[12px] text-ink-3">{rule.id}</p>
                  <h3 className="text-[16.5px] leading-snug font-semibold">{rule.name}</h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] text-ink-3">jusqu&apos;à</span>
                    <SeverityBadge severity={rule.maxSeverity} />
                  </div>
                  <p className="font-mono text-[11px] text-ink-3">{STAGE_LABEL[rule.stage]}</p>
                </header>
                <div>
                  <p className="kicker mb-1.5">Ce qui est vérifié</p>
                  <p className="text-[14.5px] leading-relaxed text-ink-2">{rule.checks}</p>
                </div>
                <div>
                  <p className="kicker mb-1.5">Pourquoi</p>
                  <p className="text-[14.5px] leading-relaxed text-ink-2">{rule.rationale}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-10 font-mono text-[12px] text-ink-3">Moteur v{ENGINE_VERSION}</p>
      <RuleFocus />
    </div>
  );
}
