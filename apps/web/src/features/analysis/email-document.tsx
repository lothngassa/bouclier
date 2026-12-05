import type { EmailInput, EvidenceField } from "@bouclier/core";
import { SeverityBadge } from "@/components/ui/severity-badge";
import { type Annotation, segment } from "./highlight";

export function Annotated({
  text,
  field,
  annotations,
}: {
  text: string;
  field: EvidenceField;
  annotations: readonly Annotation[];
}) {
  return (
    <>
      {segment(text, field, annotations).map((part, i) =>
        part.annotation ? (
          <span key={i} className="animate-rise">
            <mark className="ink-mark bg-transparent text-inherit">{part.text}</mark>
            <sup className="ink-note" aria-label={`annotation ${part.annotation.n}`}>
              {part.annotation.n}
            </sup>
          </span>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * L'email rendu comme une pièce de dossier, annoté au stylo rouge par le moteur.
 * Chaque passage suspect porte un numéro, repris dans la marge.
 */
export function EmailDocument({
  email,
  iban,
  annotations,
  settled,
}: {
  email: EmailInput;
  iban?: string | undefined;
  annotations: readonly Annotation[];
  /** Analyse terminée : avant, l'absence d'annotation ne prouve rien. */
  settled: boolean;
}) {
  const header: { label: string; field: EvidenceField; value: string | undefined }[] = [
    { label: "De", field: "from", value: email.from },
    { label: "Répondre à", field: "replyTo", value: email.replyTo },
    { label: "Chemin de retour", field: "returnPath", value: email.returnPath },
    { label: "Objet", field: "subject", value: email.subject },
    { label: "IBAN saisi", field: "iban", value: iban },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_15rem]">
      <article className="sheet rounded-[3px] px-6 py-6 sm:px-8" aria-label="Email analysé">
        <dl className="space-y-1.5 border-b border-dashed border-rule pb-4 text-[13.5px]">
          {header
            .filter((h) => h.value)
            .map((h) => (
              <div key={h.field} className="grid grid-cols-[7.5rem_1fr] gap-3">
                <dt className="kicker pt-0.5">{h.label}</dt>
                <dd className={h.field === "subject" ? "font-medium" : "font-mono text-[13px] break-all"}>
                  <Annotated text={h.value!} field={h.field} annotations={annotations} />
                </dd>
              </div>
            ))}
        </dl>
        <div className="pt-5 font-serif text-[19px] leading-[1.55] whitespace-pre-wrap text-ink">
          {email.body ? (
            <Annotated text={email.body} field="body" annotations={annotations} />
          ) : (
            <span className="text-ink-3 italic">Message vide.</span>
          )}
        </div>
      </article>

      <aside aria-label="Annotations" className="space-y-3">
        <p className="kicker">Annotations</p>
        {settled && annotations.length === 0 && (
          <p className="text-sm text-ink-3">Aucun passage suspect relevé.</p>
        )}
        <ol className="space-y-3">
          {annotations.map(({ n, finding }) => (
            <li key={n} className="animate-rise border-l-2 border-stop/60 pl-3 text-[13px]">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-stop">{n}</span>
                <SeverityBadge severity={finding.severity} />
              </div>
              <p className="mt-1 font-medium text-ink">{finding.title}</p>
              <p className="text-ink-3">{finding.detail}</p>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
