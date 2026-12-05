"use client";

import type { DnsFacts, DomainGrade, Grade } from "@bouclier/core";
import { useState } from "react";
import { cn } from "@/lib/cn";

type Result = DomainGrade & { facts: DnsFacts };
type State =
  { phase: "idle" | "running" } | { phase: "done"; result: Result } | { phase: "error"; message: string };

const GRADES: readonly Grade[] = ["A", "B", "C", "D", "E", "F"];
const EXAMPLES = ["impots.gouv.fr", "banque-france.fr", "example.com"] as const;

/** Échelle A à F : la note obtenue est la seule case encrée, les autres restent des repères. */
function GradeScale({ grade }: { grade: Grade }) {
  return (
    <ol className="flex gap-1" aria-label={`Note ${grade} sur une échelle de A à F`}>
      {GRADES.map((g) => (
        <li
          key={g}
          aria-current={g === grade ? "true" : undefined}
          className={cn(
            "grid h-8 w-8 place-items-center rounded-[4px] font-mono text-[13px]",
            g === grade ? "bg-ink text-sheet" : "border border-rule text-ink-3",
          )}
        >
          {g}
        </li>
      ))}
    </ol>
  );
}

function CopyRecord({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        });
      }}
      className="shrink-0 rounded-full border border-rule px-2.5 py-1 font-mono text-[11px] text-ink-2 hover:border-ink"
    >
      {copied ? "Copié" : "Copier"}
    </button>
  );
}

export function DomainGrader() {
  const [domain, setDomain] = useState("");
  const [state, setState] = useState<State>({ phase: "idle" });

  async function check(value: string) {
    const target = value.trim();
    if (!target) return;
    setDomain(target);
    setState({ phase: "running" });
    try {
      const res = await fetch(`/api/v1/domains/${encodeURIComponent(target)}`);
      const body: unknown = await res.json();
      if (!res.ok) {
        const detail =
          (body as { detail?: string; title?: string }).detail ?? (body as { title?: string }).title;
        return setState({ phase: "error", message: detail ?? "Analyse impossible." });
      }
      setState({ phase: "done", result: body as Result });
    } catch {
      setState({ phase: "error", message: "Connexion impossible. Réessayez." });
    }
  }

  return (
    <div className="space-y-10">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void check(domain);
        }}
        className="max-w-2xl"
      >
        <label htmlFor="domain" className="text-[13px] font-medium text-ink-2">
          Le domaine de vos adresses email
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="domain"
            className="input font-mono text-[16px]"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="monentreprise.fr"
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="submit"
            disabled={state.phase === "running"}
            className="shrink-0 rounded-md bg-ink px-5 text-[14.5px] font-medium text-sheet hover:bg-ink-2 disabled:opacity-60"
          >
            {state.phase === "running" ? "Lecture du DNS…" : "Tester"}
          </button>
        </div>
        <p className="mt-2.5 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-3">
          Essayer :
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => void check(ex)}
              className="font-mono underline decoration-rule underline-offset-2 hover:text-ink"
            >
              {ex}
            </button>
          ))}
        </p>
      </form>

      <div aria-live="polite">
        {state.phase === "error" && (
          <p
            role="alert"
            className="max-w-2xl rounded-md border border-stop/30 bg-stop/5 px-4 py-3 text-[14px] text-stop"
          >
            {state.message}
          </p>
        )}
        {state.phase === "done" && <GradeReport result={state.result} />}
      </div>
    </div>
  );
}

function GradeReport({ result }: { result: Result }) {
  return (
    <div className="animate-rise space-y-8">
      <section className="sheet grid gap-8 rounded-[3px] p-6 sm:p-8 md:grid-cols-[auto_1fr]">
        <div className="flex items-start gap-6">
          <p
            className={cn(
              "font-serif text-[8rem] leading-[0.8]",
              result.spoofable ? "text-stop" : "text-clear",
            )}
            aria-hidden
          >
            {result.grade}
          </p>
        </div>
        <div className="space-y-4">
          <p className="font-mono text-[13px] text-ink-3">{result.domain}</p>
          <h2 className="font-serif text-4xl leading-tight">{result.headline}</h2>
          <div className="flex flex-wrap items-center gap-5">
            <GradeScale grade={result.grade} />
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium",
                result.spoofable ? "bg-stop/8 text-stop" : "bg-clear/10 text-clear",
              )}
            >
              <span aria-hidden>{result.spoofable ? "✕" : "✓"}</span>
              {result.spoofable ? "Usurpable par email" : "Protégé contre l'usurpation"}
            </span>
            <span className="font-mono text-[12px] text-ink-3">{result.score} / 100</span>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="constats">
          <h3 id="constats" className="kicker mb-3">
            Ce que voit un fraudeur
          </h3>
          <ul className="divide-y divide-rule border-y border-rule">
            {result.findings.map((f) => (
              <li key={f.title} className="grid grid-cols-[1.75rem_1fr] py-3.5">
                <span aria-hidden className={cn("font-mono text-[14px]", f.ok ? "text-clear" : "text-stop")}>
                  {f.ok ? "✓" : "✕"}
                </span>
                <span>
                  <span className="block text-[14.5px] font-medium">
                    <span className="sr-only">{f.ok ? "Correct : " : "Problème : "}</span>
                    {f.title}
                  </span>
                  <span className="block text-[13.5px] text-ink-3">{f.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="correctifs">
          <h3 id="correctifs" className="kicker mb-3">
            {result.fixes.length
              ? `${result.fixes.length} correctif${result.fixes.length > 1 ? "s" : ""} à transmettre à votre prestataire`
              : "Aucun correctif nécessaire"}
          </h3>
          {result.fixes.length ? (
            <ol className="space-y-4">
              {result.fixes.map((fix, i) => (
                <li key={fix.title} className="rounded-md border border-rule bg-sheet p-4">
                  <p className="text-[14.5px] font-medium">
                    <span className="mr-2 font-mono text-ink-3">{i + 1}.</span>
                    {fix.title}
                  </p>
                  <p className="mt-1 text-[13.5px] text-ink-3">{fix.why}</p>
                  <div className="mt-3 flex items-start gap-3 rounded-[4px] bg-paper-2 px-3 py-2.5">
                    <code className="min-w-0 flex-1 font-mono text-[12px] break-all text-ink-2">
                      <span className="text-ink-3">
                        {fix.record.host} {fix.record.type}{" "}
                      </span>
                      &quot;{fix.record.value}&quot;
                    </code>
                    <CopyRecord value={fix.record.value} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[14.5px] text-ink-2">
              Vos enregistrements SPF et DMARC empêchent l&apos;envoi de faux emails à votre nom.
            </p>
          )}
        </section>
      </div>

      <details className="rounded-md border border-rule bg-sheet px-4 py-3 text-[13px]">
        <summary className="cursor-pointer text-ink-2">Enregistrements DNS lus</summary>
        <dl className="mt-3 grid gap-2 font-mono text-[12px] text-ink-2 sm:grid-cols-[5rem_1fr]">
          <dt className="text-ink-3">SPF</dt>
          <dd className="break-all">{result.facts.spf.record ?? "absent"}</dd>
          <dt className="text-ink-3">DMARC</dt>
          <dd className="break-all">{result.facts.dmarc.record ?? "absent"}</dd>
          <dt className="text-ink-3">MX</dt>
          <dd>{result.facts.mx ? "présent" : "absent"}</dd>
        </dl>
      </details>
    </div>
  );
}
