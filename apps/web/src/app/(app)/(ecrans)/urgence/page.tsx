import type { Metadata } from "next";
import { SourceNote } from "@/components/ui/source-note";
import { EMERGENCY_STEPS } from "@/content/emergency";

export const metadata: Metadata = {
  title: "J'ai déjà payé un faux RIB",
  description:
    "La marche à suivre, dans l'ordre, après un virement frauduleux : rappel des fonds, preuves, plainte, accompagnement.",
};

export default function UrgencePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pt-14 sm:px-8">
      <p className="kicker text-stop">Procédure d&apos;urgence</p>
      <h1 className="mt-3 max-w-3xl font-serif text-5xl leading-[1.02] tracking-tight sm:text-6xl">
        Le virement est parti. Chaque heure compte.
      </h1>
      <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
        Suivez ces étapes dans l&apos;ordre. La première est la seule qui peut encore faire revenir
        l&apos;argent : faites-la avant de lire la suite.
      </p>

      <a
        href="#etape-1"
        className="mt-8 inline-flex items-center gap-3 rounded-md border border-stop/40 bg-stop/5 px-5 py-3.5 text-[15px] font-medium text-stop"
      >
        <span className="grid size-6 place-items-center rounded-full bg-stop font-mono text-[12px] text-sheet">
          1
        </span>
        Appelez votre banque maintenant : « rappel des fonds pour fraude »
      </a>

      <ol className="mt-16 border-t border-rule">
        {EMERGENCY_STEPS.map((step, i) => (
          <li
            key={step.title}
            id={`etape-${i + 1}`}
            className="grid scroll-mt-24 gap-4 border-b border-rule py-10 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-10"
          >
            <div>
              <span className="font-serif text-5xl leading-none text-ink-3">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p
                className={`mt-3 font-mono text-[11px] tracking-[0.12em] uppercase ${i === 0 ? "text-stop" : "text-ink-3"}`}
              >
                {step.when}
              </p>
            </div>
            <div className="max-w-2xl">
              <h2 className="text-[22px] leading-snug font-semibold tracking-tight">{step.title}</h2>
              <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{step.body}</p>
              <ul className="mt-5 space-y-2.5">
                {step.points.map((point) => (
                  <li
                    key={point}
                    className="grid grid-cols-[1.25rem_1fr] text-[14.5px] leading-relaxed text-ink-2"
                  >
                    <span aria-hidden className="text-ink-3">
                      ›
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="kicker">Sources</span>
                {step.sources.map((id) => (
                  <SourceNote key={id} id={id} />
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-10 max-w-2xl text-[13px] leading-relaxed text-ink-3">
        Ces informations générales ne remplacent pas un conseil juridique. Elles reprennent les
        recommandations publiques des organismes cités, consultées en décembre 2026.
      </p>
    </div>
  );
}
