import { analyzePayment, type AnalysisReport } from "@bouclier/core";
import { fixtureDependencies, SCENARIO_REQUESTS } from "@bouclier/core/demo";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { Stamp } from "@/components/ui/stamp";
import { Annotated } from "@/features/analysis/email-document";
import { annotationsOf } from "@/features/analysis/highlight";

/**
 * Le spécimen n'est pas une maquette : c'est le vrai moteur, exécuté au build sur le scénario
 * de démonstration (domaines fictifs, DNS simulé). Mis en cache, il ne coûte rien à l'affichage.
 */
async function specimenReport(): Promise<AnalysisReport> {
  "use cache";
  return analyzePayment(SCENARIO_REQUESTS.fakeSupplier, fixtureDependencies());
}

export async function Specimen() {
  const report = await specimenReport();
  const email = SCENARIO_REQUESTS.fakeSupplier.email;
  const annotations = annotationsOf(report.findings);

  return (
    <figure>
      <div className="relative">
        <div
          aria-hidden
          className="sheet absolute inset-0 translate-x-3 translate-y-3 rotate-[1.2deg] rounded-[3px]"
        />
        <article
          className="sheet relative rounded-[3px] px-6 pt-6 pb-7 sm:px-8"
          aria-label="Exemple d'email frauduleux annoté"
        >
          <dl className="space-y-1 border-b border-dashed border-rule pb-4 text-[12.5px]">
            {(
              [
                ["De", "from", email.from],
                ["Répondre à", "replyTo", email.replyTo],
                ["Objet", "subject", email.subject],
              ] as const
            ).map(([label, field, value]) => (
              <div key={field} className="grid grid-cols-[6.5rem_1fr] gap-2">
                <dt className="kicker pt-0.5">{label}</dt>
                <dd className={field === "subject" ? "font-medium" : "font-mono text-[12px] break-all"}>
                  <Annotated text={value} field={field} annotations={annotations} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="max-h-[17.5rem] overflow-hidden [mask-image:linear-gradient(black_80%,transparent)] pt-4 font-serif text-[17px] leading-[1.55] whitespace-pre-wrap">
            <Annotated text={email.body} field="body" annotations={annotations} />
          </div>
          <div className="absolute top-24 right-5 sm:right-8">
            <Stamp verdict={report.verdict} size="lg" />
          </div>
        </article>
      </div>

      <figcaption className="relative mt-8 grid gap-3 sm:grid-cols-[auto_1fr] sm:gap-6">
        <p className="flex items-baseline gap-1">
          <span className="font-serif text-6xl leading-none text-stop tabular-nums">{report.score}</span>
          <span className="font-mono text-[12px] text-ink-3">/ 100</span>
        </p>
        <ol className="space-y-1.5 text-[13px]">
          {annotations.slice(0, 4).map(({ n, finding }) => (
            <li key={n} className="flex items-center gap-2">
              <span className="w-3 font-mono text-[11px] font-semibold text-stop">{n}</span>
              <SeverityBadge severity={finding.severity} />
              <span className="truncate text-ink-2">{finding.title}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
