"use client";

import type { CSSProperties } from "react";
import { useRef, useState } from "react";
import { ArrowRightIcon, CheckIcon, GlobeIcon, VerdictShieldIcon } from "@/components/ui/icons";
import { CopyButton } from "./copy-button";
import styles from "./domain-grade.module.css";
import { GradeRing } from "./grade-ring";
import { AlertCircleIcon, InboxIcon, RetryIcon, SendIcon, ShieldCheckIcon } from "./icons";
import {
  type CheckCard,
  checkCards,
  EMPTY_DOMAIN,
  fixesHeading,
  fixesMessage,
  type GradeResult,
  OFFLINE,
  readProblem,
  readTime,
  type Trouble,
} from "./present";

type State =
  | { readonly phase: "idle" }
  | { readonly phase: "running"; readonly domain: string }
  | { readonly phase: "done"; readonly result: GradeResult; readonly readAt: Date }
  | { readonly phase: "problem"; readonly domain: string; readonly problem: Trouble };

const GRADES = ["A", "B", "C", "D", "E", "F"] as const;
/** Deux domaines protégés et un qui ne l'est pas, pour que la démo montre aussi des correctifs. */
const EXAMPLES = ["impots.gouv.fr", "banque-france.fr", "test.com"] as const;
const CHECK_ICON = { spf: SendIcon, dmarc: ShieldCheckIcon, mx: InboxIcon } as const;

const READS = [
  { key: "spf", name: "SPF", text: "qui a le droit d'envoyer vos emails" },
  { key: "dmarc", name: "DMARC", text: "ce que font les messageries d'un faux" },
  { key: "mx", name: "MX", text: "si le domaine reçoit des emails" },
] as const;

export function DomainGrader() {
  const [domain, setDomain] = useState("");
  const [state, setState] = useState<State>({ phase: "idle" });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const run = useRef(0);

  async function check(value: string) {
    const target = value.trim();
    if (!target) {
      setFieldError(EMPTY_DOMAIN);
      setState({ phase: "idle" });
      input.current?.focus();
      return;
    }
    const id = ++run.current;
    setDomain(target);
    setFieldError(null);
    setAnnounce("");
    setState({ phase: "running", domain: target });
    try {
      // Pas de cache : la note affichée est toujours une lecture faite maintenant.
      const res = await fetch(`/api/v1/domains/${encodeURIComponent(target)}`, { cache: "no-store" });
      const body: unknown = await res.json().catch(() => null);
      if (id !== run.current) return;
      if (res.ok && body) {
        const result = body as GradeResult;
        setState({ phase: "done", result, readAt: new Date() });
        setAnnounce(
          `Note ${result.grade} pour ${result.domain} : ${result.spoofable ? "usurpable par email" : "protégé contre l'usurpation"}.`,
        );
        return;
      }
      const problem = readProblem(res.ok ? 500 : res.status, body);
      if (problem.kind === "invalid") {
        setFieldError(problem.message);
        setState({ phase: "idle" });
        input.current?.focus();
      } else setState({ phase: "problem", domain: target, problem });
    } catch {
      if (id === run.current) setState({ phase: "problem", domain: target, problem: OFFLINE });
    }
  }

  const running = state.phase === "running";
  return (
    <div className={styles.root}>
      <div className={styles.search}>
        <form
          aria-label="Tester un domaine"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void check(domain);
          }}
        >
          <label htmlFor="domain" className={styles.label}>
            Le domaine de vos adresses email
          </label>
          <div className={styles.row}>
            <div className={styles.field}>
              <GlobeIcon className={styles.fieldIcon} />
              <input
                ref={input}
                id="domain"
                className={styles.input}
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="monentreprise.fr"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="go"
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? "domain-error domain-help" : "domain-help"}
              />
            </div>
            <button type="submit" disabled={running} className={styles.go}>
              {running ? (
                <>
                  <span className={styles.spin} aria-hidden="true" />
                  Lecture du DNS…
                </>
              ) : (
                <>
                  Tester
                  <ArrowRightIcon />
                </>
              )}
            </button>
          </div>
          {fieldError && (
            <p id="domain-error" role="alert" className={styles.fieldError}>
              <AlertCircleIcon />
              {fieldError}
            </p>
          )}
          <p className={styles.try}>
            Essayer :
            {EXAMPLES.map((example) => (
              <button key={example} type="button" className={styles.chip} onClick={() => void check(example)}>
                {example}
              </button>
            ))}
          </p>
          <p id="domain-help" className={styles.help}>
            Une adresse email ou une URL fonctionne aussi : Bouclier n&apos;en garde que le domaine.
          </p>
        </form>
        <div className={styles.reads}>
          <p className={styles.readsTitle}>Ce que Bouclier lit</p>
          <ul>
            {READS.map(({ key, name, text }) => {
              const Glyph = CHECK_ICON[key];
              return (
                <li key={key}>
                  <span className={styles.icon}>
                    <Glyph />
                  </span>
                  <b>{name}</b>
                  {text}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      <div className={styles.out} aria-busy={running || undefined}>
        {state.phase === "running" && <Reading domain={state.domain} />}
        {state.phase === "done" && (
          <GradeReport result={state.result} readAt={state.readAt} onAnnounce={setAnnounce} />
        )}
        {state.phase === "problem" && (
          <ProblemCard problem={state.problem} onRetry={() => void check(state.domain)} />
        )}
      </div>
    </div>
  );
}

/** Lecture en cours : anneau qui tourne et squelette des trois cartes. */
function Reading({ domain }: { readonly domain: string }) {
  return (
    <>
      <section className={styles.hero} aria-label="Lecture en cours">
        <GradeRing />
        <span className={styles.heroDivider} aria-hidden="true" />
        <div className={styles.heroText}>
          <span className={styles.badgeWait} aria-hidden="true" />
          <h2 className={styles.heroTitle}>Lecture des enregistrements publics de {domain}</h2>
          <p className={styles.heroLead}>SPF, DMARC et MX, auprès de deux résolveurs publics.</p>
        </div>
      </section>
      <div className={styles.checks} aria-hidden="true">
        {READS.map(({ key, name }, i) => {
          const Glyph = CHECK_ICON[key];
          return (
            <div key={key} className={styles.card}>
              <div className={styles.cardHead}>
                <span className={styles.icon}>
                  <Glyph />
                </span>
                <p className={styles.cardName}>{name}</p>
              </div>
              <span className={styles.skel} style={{ width: `${[78, 64, 70][i]}%` }} />
              <span className={styles.skel} style={{ width: "94%" }} />
              <span className={styles.skel} style={{ width: `${[56, 72, 48][i]}%` }} />
            </div>
          );
        })}
      </div>
    </>
  );
}

function ProblemCard({ problem, onRetry }: { readonly problem: Trouble; readonly onRetry: () => void }) {
  const missing = problem.kind === "missing";
  return (
    <section className={styles.problem} role={missing ? "status" : "alert"}>
      <span className={styles.icon}>{missing ? <GlobeIcon /> : <AlertCircleIcon />}</span>
      <div>
        <h2 className={styles.problemTitle}>{problem.title}</h2>
        <p className={styles.problemText}>{problem.detail}</p>
        {missing ? (
          <p className={styles.problemText}>
            Vérifiez l&apos;orthographe : c&apos;est la partie qui suit @ dans vos adresses email.
          </p>
        ) : (
          <button type="button" className={styles.retry} onClick={onRetry}>
            <RetryIcon />
            Réessayer
          </button>
        )}
      </div>
    </section>
  );
}

function GradeReport({
  result,
  readAt,
  onAnnounce,
}: {
  readonly result: GradeResult;
  readonly readAt: Date;
  readonly onAnnounce: (message: string) => void;
}) {
  const cards = checkCards(result);
  const count = result.fixes.length;
  return (
    <>
      <section className={styles.hero} aria-labelledby="note-titre">
        <GradeRing grade={result.grade} score={result.score} />
        <span className={styles.heroDivider} aria-hidden="true" />
        <div className={styles.heroText}>
          <span className={styles.badge} data-verdict={result.spoofable ? "stop" : "clear"}>
            <VerdictShieldIcon mark={result.spoofable ? "alert" : "check"} />
            {result.spoofable ? "Usurpable par email" : "Protégé contre l'usurpation"}
          </span>
          <h2 id="note-titre" className={styles.heroTitle}>
            {result.headline}
          </h2>
          <p className={styles.heroLead}>{fixesHeading(count)}.</p>
          <div className={styles.heroMeta}>
            <ol className={styles.scale} aria-label={`Note ${result.grade} sur une échelle de A à F`}>
              {GRADES.map((g) => (
                <li key={g} aria-current={g === result.grade ? "true" : undefined}>
                  {g}
                </li>
              ))}
            </ol>
            <p className={styles.live}>
              <span>
                Lu en direct à <time dateTime={readAt.toISOString()}>{readTime(readAt)}</time>, dans le DNS
                public
              </span>
            </p>
          </div>
        </div>
      </section>

      <section className={styles.checks} aria-label="Ce que voit un fraudeur">
        {cards.map((card, i) => (
          <CheckTile key={card.key} card={card} index={i} />
        ))}
      </section>

      {count ? (
        <section aria-labelledby="correctifs" className={styles.fixes} style={{ "--i": 3 } as CSSProperties}>
          <div className={styles.fixesHead}>
            <h2 id="correctifs" className={styles.fixesTitle}>
              {fixesHeading(count)}
            </h2>
            <CopyButton
              text={fixesMessage(result)}
              label={count > 1 ? `Copier les ${count} correctifs` : "Copier le correctif"}
              selectId="correctifs-message"
              className={styles.copyAll}
              onAnnounce={onAnnounce}
            >
              {count > 1 ? `Copier les ${count} correctifs` : "Copier le correctif"}
            </CopyButton>
          </div>
          <pre id="correctifs-message" className="sr-only">
            {fixesMessage(result)}
          </pre>
          <ol className={styles.fixList}>
            {result.fixes.map((fix, i) => (
              <li key={fix.title} className={styles.fix}>
                <span className={styles.fixNumber} aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3 className={styles.fixTitle}>{fix.title}</h3>
                  <p className={styles.fixWhy}>{fix.why}</p>
                </div>
                <dl className={styles.record}>
                  <div className={styles.recordRow}>
                    <dt>Hôte</dt>
                    <dd>
                      <span>
                        <code id={`correctif-${i + 1}-hote`}>{fix.record.host}</code>
                      </span>
                      <CopyButton
                        text={fix.record.host}
                        label={`Copier l'hôte du correctif ${i + 1}`}
                        selectId={`correctif-${i + 1}-hote`}
                        className={styles.copy}
                        onAnnounce={onAnnounce}
                      />
                    </dd>
                  </div>
                  <div className={styles.recordRow}>
                    <dt>Type</dt>
                    <dd>
                      <span>
                        <code>{fix.record.type}</code>
                      </span>
                    </dd>
                  </div>
                  <div className={styles.recordRow}>
                    <dt>Valeur</dt>
                    <dd>
                      <span>
                        <code id={`correctif-${i + 1}-valeur`}>{fix.record.value}</code>
                      </span>
                      <CopyButton
                        text={fix.record.value}
                        label={`Copier la valeur du correctif ${i + 1}`}
                        selectId={`correctif-${i + 1}-valeur`}
                        className={styles.copy}
                        onAnnounce={onAnnounce}
                      />
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <section className={styles.allGood} style={{ "--i": 3 } as CSSProperties}>
          <span className={styles.icon}>
            <CheckIcon strokeWidth={2.4} />
          </span>
          <div>
            <h2 className={styles.fixTitle}>Aucun correctif nécessaire</h2>
            <p className={styles.fixWhy}>
              Vos enregistrements SPF et DMARC empêchent l&apos;envoi de faux emails à votre nom.
            </p>
          </div>
        </section>
      )}
    </>
  );
}

function CheckTile({ card, index }: { readonly card: CheckCard; readonly index: number }) {
  const Glyph = CHECK_ICON[card.key];
  return (
    <article
      className={styles.card}
      style={{ "--i": index } as CSSProperties}
      aria-labelledby={`carte-${card.key}`}
    >
      <div className={styles.cardHead}>
        <span className={styles.icon}>
          <Glyph />
        </span>
        <div>
          <h3 id={`carte-${card.key}`} className={styles.cardName}>
            {card.name}
          </h3>
          <p className={styles.cardRole}>{card.role}</p>
        </div>
        <span className={styles.pill} data-tone={card.tone}>
          {card.status}
        </span>
      </div>
      <p className={styles.cardTitle}>{card.title}</p>
      <p className={styles.cardDetail}>{card.detail}</p>
      <p className={styles.cardRecord}>
        <span>Enregistrement lu</span>
        {card.record ? <code>{card.record}</code> : <i>Aucun enregistrement</i>}
      </p>
    </article>
  );
}
