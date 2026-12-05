import { AI_RISK_CAP, type Category, ruleCatalog, THRESHOLDS } from "@bouclier/core";
import Link from "next/link";

const STEPS: readonly { category: Category; title: string; text: string }[] = [
  {
    category: "iban",
    title: "Le compte bancaire",
    text: "Clé de contrôle, pays, banque, et surtout : est-ce le RIB que vous payez d'habitude ?",
  },
  {
    category: "sender",
    title: "L'expéditeur",
    text: "Adresse sosie lettre par lettre, messagerie gratuite, réponses détournées, authentification.",
  },
  {
    category: "domain",
    title: "Le domaine",
    text: "Date de création dans le registre, protections SPF et DMARC, existence réelle.",
  },
  {
    category: "message",
    title: "Le message",
    text: "Urgence, confidentialité, « ne m'appelez pas » : les leviers du fraudeur, cités mot pour mot.",
  },
];

/**
 * Le principe du moteur en une figure : les règles décident, l'IA explique.
 * La part de l'IA est bornée, et la figure le montre à l'échelle.
 */
export function HowItReads() {
  const rules = ruleCatalog();
  const count = (c: Category) => rules.filter((r) => r.category === c).length;

  return (
    <section aria-labelledby="lecture" className="border-t border-rule">
      <div className="mx-auto grid max-w-7xl gap-16 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="kicker">Comment Bouclier lit une demande</p>
          <h2 id="lecture" className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
            Quatre lectures, un verdict, chaque raison citée.
          </h2>
          <ol className="mt-10 border-t border-rule">
            {STEPS.map((step, i) => (
              <li
                key={step.category}
                className="grid grid-cols-[2.5rem_1fr_auto] gap-x-3 border-b border-rule py-5"
              >
                <span className="font-mono text-[12px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block text-[16px] font-medium">{step.title}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-ink-3">{step.text}</span>
                </span>
                <Link
                  href={`/regles#${step.category}`}
                  className="self-start font-mono text-[11.5px] text-ink-3 hover:text-accent"
                >
                  {count(step.category)} règles
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:pt-24">
          <figure className="sheet rounded-[3px] p-6 sm:p-8">
            <p className="kicker">Principe de conception</p>
            <p className="mt-2 font-serif text-3xl leading-tight">L&apos;IA explique. Elle ne décide pas.</p>
            <div
              className="mt-8 space-y-5"
              role="img"
              aria-label={`Échelle de l'indice de risque de 0 à 100. Les règles peuvent porter l'indice jusqu'à 100, l'IA seule au plus jusqu'à ${AI_RISK_CAP * 100}, sous le seuil stop fixé à ${THRESHOLDS.stop}.`}
            >
              {[
                { label: "Règles déterministes", max: 100, className: "bg-ink" },
                { label: "Signaux de l'IA seule", max: AI_RISK_CAP * 100, className: "bg-ink-3" },
              ].map((lane) => (
                <div key={lane.label}>
                  <div className="flex justify-between text-[13px]">
                    <span className="text-ink-2">{lane.label}</span>
                    <span className="font-mono text-ink-3">jusqu&apos;à {lane.max}</span>
                  </div>
                  <div className="relative mt-2 h-2 rounded-full bg-rule-2">
                    <div
                      className={`h-full rounded-full ${lane.className}`}
                      style={{ width: `${lane.max}%` }}
                    />
                    <span
                      className="absolute -top-1.5 h-5 w-px bg-stop"
                      style={{ left: `${THRESHOLDS.stop}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="relative h-4 font-mono text-[10.5px] text-stop">
                <span
                  className="absolute"
                  style={{ left: `${THRESHOLDS.stop}%`, transform: "translateX(-50%)" }}
                >
                  seuil stop {THRESHOLDS.stop}
                </span>
              </p>
            </div>
            <figcaption className="mt-6 border-t border-dashed border-rule pt-5 text-[14px] leading-relaxed text-ink-2">
              Les signaux de l&apos;IA sont plafonnés à {AI_RISK_CAP * 100} points : seule, elle ne peut
              jamais bloquer un paiement, ni faire baisser un risque détecté par les règles. Les consignes
              cachées dans un email sont traitées comme des données, jamais comme des ordres.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
