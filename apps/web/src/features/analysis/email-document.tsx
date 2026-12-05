import type { EmailInput, EvidenceField } from "@bouclier/core";
import { cn } from "@/lib/cn";
import styles from "./atelier.module.css";
import { type Annotation, segment } from "./highlight";
import { SeverityTag } from "./severity-tag";

/**
 * Un champ du message, ses passages suspects surlignés et numérotés. Les classes par défaut
 * sont celles de la page d'accueil (specimen) ; l'atelier passe les siennes.
 */
export function Annotated({
  text,
  field,
  annotations,
  markClassName = "ink-mark bg-transparent text-inherit",
  noteClassName = "ink-note",
}: Readonly<{
  text: string;
  field: EvidenceField;
  annotations: readonly Annotation[];
  markClassName?: string;
  noteClassName?: string;
}>) {
  return (
    <>
      {segment(text, field, annotations).map((part, i) =>
        part.annotation ? (
          // Les segments d'un texte figé n'ont pas d'autre identité que leur rang.
          <span key={i} className="animate-rise">
            <mark className={markClassName}>{part.text}</mark>
            <sup className={noteClassName}>
              <span className="sr-only">annotation </span>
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
 * L'email annoté : chaque passage suspect porte un numéro, repris dans la marge avec la règle
 * qui l'a relevé. L'atelier ne l'affiche qu'avec le rapport : avant, ou après une erreur,
 * l'absence d'annotation ne prouverait rien.
 */
export function EmailDocument({
  email,
  iban,
  annotations,
}: Readonly<{
  email: EmailInput;
  iban?: string | undefined;
  annotations: readonly Annotation[];
}>) {
  const header: { label: string; field: EvidenceField; value: string | undefined }[] = [
    { label: "De", field: "from", value: email.from },
    { label: "Répondre à", field: "replyTo", value: email.replyTo },
    { label: "Chemin de retour", field: "returnPath", value: email.returnPath },
    { label: "Objet", field: "subject", value: email.subject },
    { label: "IBAN saisi", field: "iban", value: iban },
  ];
  const mark = { annotations, markClassName: styles.mark, noteClassName: styles.sup };

  return (
    <section className={cn(styles.card, styles.doc)} id="preuve-message" aria-labelledby="email-title">
      <div>
        <h3 id="email-title" className={styles.h3}>
          L&apos;email, annoté
        </h3>
        <p className={styles.sub}>Chaque passage suspect porte un numéro, repris dans la marge.</p>
        <article className={styles.paper} aria-label="Email analysé">
          <dl className={styles.paperHead}>
            {header.map(
              (h) =>
                h.value && (
                  <div key={h.field}>
                    <dt>{h.label}</dt>
                    <dd className={h.field === "subject" ? undefined : styles.mono}>
                      <Annotated text={h.value} field={h.field} {...mark} />
                    </dd>
                  </div>
                ),
            )}
          </dl>
          <div className={styles.body}>
            {email.body ? (
              <Annotated text={email.body} field="body" {...mark} />
            ) : (
              <span className={styles.empty}>Message vide.</span>
            )}
          </div>
        </article>
      </div>

      <aside className={styles.margin} aria-label="Annotations">
        {annotations.length === 0 ? (
          <p className={styles.sub}>Aucun passage suspect relevé.</p>
        ) : (
          <ol className={styles.notes}>
            {annotations.map(({ n, finding }) => (
              <li key={n}>
                <span className={styles.noteNumber}>{n}</span>
                <span className={styles.noteBody}>
                  <span className={styles.noteHead}>
                    <SeverityTag severity={finding.severity} />
                    {finding.ruleId}
                  </span>
                  <span className={styles.noteTitle}>{finding.title}</span>
                  <span>{finding.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </section>
  );
}
