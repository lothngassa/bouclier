"use client";

import { type EmailInput, parseRawEmail, toDomain } from "@bouclier/core";
import { SCENARIO_REQUESTS } from "@bouclier/core/demo";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { ActionPlan } from "./action-plan";
import { DomainAge } from "./domain-age";
import { EmailDocument } from "./email-document";
import { FindingsTable } from "./findings-table";
import { annotationsOf } from "./highlight";
import { LookalikeDiff } from "./lookalike-diff";
import { RiskBreakdown } from "./risk-breakdown";
import { StageTrail } from "./stage-trail";
import { useAnalysis } from "./use-analysis";
import { VerdictPanel } from "./verdict-panel";

type Attachment = {
  name: string;
  mediaType: "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
  data: string;
};

const SCENARIOS = [
  { id: "fakeSupplier", n: "01", title: "Le faux fournisseur", tag: "Domaine sosie, compte à l'étranger" },
  { id: "hijackedMailbox", n: "02", title: "La boîte mail piratée", tag: "L'angle mort des banques" },
  { id: "genuineInvoice", n: "03", title: "La vraie facture", tag: "Tout est en ordre" },
] as const;

const EMPTY_EMAIL = { from: "", replyTo: "", subject: "", body: "" };
const ACCEPTED = ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const;

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between">
        <span className="text-[12.5px] font-medium text-ink-2">{label}</span>
        {hint && <span className="text-[11px] text-ink-3">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Workbench() {
  const [supplier, setSupplier] = useState({ name: "", domain: "", iban: "" });
  const [email, setEmail] = useState(EMPTY_EMAIL);
  const [iban, setIban] = useState("");
  const [mode, setMode] = useState<"fields" | "raw">("fields");
  const [raw, setRaw] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [scenario, setScenario] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const { state, run, reset } = useAnalysis();

  const shownEmail: EmailInput = useMemo(
    () => (mode === "raw" && raw.trim() ? parseRawEmail(raw) : email),
    [mode, raw, email],
  );
  const annotations = useMemo(() => annotationsOf(state.findings), [state.findings]);
  const report = state.report;

  function loadScenario(id: (typeof SCENARIOS)[number]["id"]) {
    const s = SCENARIO_REQUESTS[id];
    setSupplier({ name: s.supplier.name, domain: s.supplier.domain, iban: s.supplier.iban });
    setEmail({ ...EMPTY_EMAIL, ...s.email });
    setIban("");
    setMode("fields");
    setAttachment(null);
    setScenario(id);
    reset();
  }

  async function onAttachment(file: File | undefined) {
    setFileError(null);
    if (!file) return setAttachment(null);
    const type = ACCEPTED.find((t) => t === file.type);
    if (!type) return setFileError("Formats acceptés : PDF, PNG, JPG, WEBP.");
    if (file.size > 3 * 1024 * 1024) return setFileError("3 Mo au maximum.");
    const data = btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())));
    setAttachment({ name: file.name, mediaType: type, data });
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    void run({
      supplier: Object.fromEntries(Object.entries(supplier).filter(([, v]) => v.trim())),
      ...(mode === "raw" ? { rawEmail: raw } : { email: { ...email, replyTo: email.replyTo || undefined } }),
      ...(iban.trim() ? { iban } : {}),
      ...(attachment ? { attachment } : {}),
    });
  }

  const lookalike = report?.findings.find((f) => f.ruleId === "BCL-SND-001" && f.severity !== "pass");
  const referenceDomain = supplier.domain ? toDomain(supplier.domain) : null;

  return (
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <header className="no-print grid gap-8 pt-14 pb-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="kicker">Analyseur</p>
          <h1 className="mt-3 max-w-2xl font-serif text-5xl leading-[1.02] tracking-tight sm:text-6xl">
            Montrez-nous la demande. <em className="text-ink-3">Avant</em> de payer.
          </h1>
        </div>
        <div
          className="grid gap-2 sm:grid-cols-3 lg:w-[38rem]"
          role="group"
          aria-label="Scénarios de démonstration"
        >
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => loadScenario(s.id)}
              className={cn(
                "rounded-md border px-3.5 py-3 text-left transition",
                scenario === s.id ? "border-ink bg-sheet" : "border-rule hover:border-ink-3",
              )}
            >
              <span className="font-mono text-[10.5px] text-ink-3">DÉMO {s.n}</span>
              <span className="mt-0.5 block text-[13.5px] font-medium">{s.title}</span>
              <span className="block text-[11.5px] text-ink-3">{s.tag}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)]">
        <form
          onSubmit={submit}
          onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && submit()}
          className="no-print space-y-6 self-start lg:sticky lg:top-20"
          aria-label="Demande de paiement à analyser"
        >
          <fieldset className="space-y-3 rounded-md border border-rule p-4">
            <legend className="px-1.5 text-[13px] font-semibold">Votre fournisseur de référence</legend>
            <Field label="Nom">
              <input
                className="input"
                value={supplier.name}
                onChange={(e) => setSupplier({ ...supplier, name: e.target.value })}
                placeholder="Atelier Dupont"
              />
            </Field>
            <Field label="Domaine email habituel">
              <input
                className="input font-mono"
                value={supplier.domain}
                onChange={(e) => setSupplier({ ...supplier, domain: e.target.value })}
                placeholder="atelier-dupont.fr"
                spellCheck={false}
              />
            </Field>
            <Field label="IBAN payé d'habitude">
              <input
                className="input font-mono"
                value={supplier.iban}
                onChange={(e) => setSupplier({ ...supplier, iban: e.target.value })}
                placeholder="FR76 …"
                spellCheck={false}
              />
            </Field>
          </fieldset>

          <fieldset className="space-y-3">
            <div className="flex items-center justify-between">
              <legend className="text-[13px] font-semibold">Le message reçu</legend>
              <div className="flex rounded-full border border-rule p-0.5 text-[12px]" role="tablist">
                {(["fields", "raw"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => setMode(m)}
                    className={cn(
                      "rounded-full px-3 py-1 transition",
                      mode === m ? "bg-ink text-sheet" : "text-ink-2",
                    )}
                  >
                    {m === "fields" ? "Champs" : "Email original"}
                  </button>
                ))}
              </div>
            </div>

            {mode === "fields" ? (
              <>
                <Field label="De">
                  <input
                    className="input font-mono"
                    value={email.from}
                    onChange={(e) => setEmail({ ...email, from: e.target.value })}
                    placeholder="compta@fournisseur.fr"
                    spellCheck={false}
                  />
                </Field>
                <Field label="Répondre à" hint="si différent">
                  <input
                    className="input font-mono"
                    value={email.replyTo}
                    onChange={(e) => setEmail({ ...email, replyTo: e.target.value })}
                    spellCheck={false}
                  />
                </Field>
                <Field label="Objet">
                  <input
                    className="input"
                    value={email.subject}
                    onChange={(e) => setEmail({ ...email, subject: e.target.value })}
                  />
                </Field>
                <Field label="Message">
                  <textarea
                    className="input min-h-40 resize-y leading-relaxed"
                    value={email.body}
                    onChange={(e) => setEmail({ ...email, body: e.target.value })}
                    placeholder="Collez le texte de l'email…"
                  />
                </Field>
              </>
            ) : (
              <Field label="Email original" hint="Gmail : ⋮ puis « Afficher l'original »">
                <textarea
                  className="input min-h-64 resize-y font-mono text-[12px] leading-relaxed"
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                  placeholder={"Return-Path: …\nAuthentication-Results: …\nFrom: …"}
                  spellCheck={false}
                />
              </Field>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label="IBAN demandé" hint="sinon détecté">
                <input
                  className="input font-mono"
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  placeholder="auto"
                  spellCheck={false}
                />
              </Field>
              <Field label="Facture jointe">
                <span className="input flex cursor-pointer items-center gap-2 truncate text-ink-3 hover:text-ink">
                  <span aria-hidden>＋</span>
                  <span className="truncate">{attachment?.name ?? "PDF ou photo"}</span>
                  <input
                    type="file"
                    accept={ACCEPTED.join(",")}
                    className="sr-only"
                    onChange={(e) => void onAttachment(e.target.files?.[0])}
                  />
                </span>
              </Field>
            </div>
            {fileError && <p className="text-[12.5px] text-stop">{fileError}</p>}
          </fieldset>

          <button
            type="submit"
            disabled={state.phase === "running"}
            className="group flex w-full items-center justify-between rounded-md bg-ink px-5 py-3.5 text-[15px] font-medium text-sheet transition hover:bg-ink-2 disabled:opacity-60"
          >
            <span>{state.phase === "running" ? "Analyse en cours…" : "Analyser la demande"}</span>
            <kbd className="font-mono text-[11px] text-sheet/50">Ctrl ↵</kbd>
          </button>
          {state.error && (
            <p
              role="alert"
              className="rounded-md border border-stop/30 bg-stop/5 px-4 py-3 text-[13px] text-stop"
            >
              {state.error}
            </p>
          )}
        </form>

        <div className="min-w-0 space-y-6" aria-live="polite">
          {state.phase === "idle" ? (
            <EmptyState />
          ) : (
            <>
              <div className="no-print">
                <StageTrail stages={state.stages} />
              </div>
              {report && <VerdictPanel report={report} />}
              <EmailDocument email={shownEmail} iban={iban || undefined} annotations={annotations} />
              {report && (
                <>
                  <RiskBreakdown findings={report.findings} />
                  {lookalike && report.sender && referenceDomain && (
                    <LookalikeDiff reference={referenceDomain} candidate={report.sender.domain} />
                  )}
                  {report.domain && <DomainAge domain={report.domain} now={new Date()} />}
                  <ActionPlan actions={report.actions} verdict={report.verdict} />
                  <FindingsTable findings={report.findings} />
                  <div className="no-print flex flex-wrap items-center justify-between gap-3 font-mono text-[11.5px] text-ink-3">
                    <span>
                      Moteur v{report.meta.engineVersion},{" "}
                      {report.meta.reviewer === "ai"
                        ? "message relu par Claude"
                        : (report.meta.reviewerNote ?? "règles déterministes")}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="rounded-full border border-rule px-3 py-1.5 text-ink-2 hover:border-ink"
                    >
                      Imprimer le rapport
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  const steps = [
    ["Compte bancaire", "Clé de contrôle, pays, changement par rapport à votre référentiel."],
    ["Expéditeur", "Adresse sosie, messagerie gratuite, réponses détournées, authentification."],
    ["Domaine", "Existence, date de création, protections contre l'usurpation."],
    ["Message", "Urgence, dissuasion d'appeler, prétextes : la signature des fraudeurs."],
  ];
  return (
    <div className="rounded-md border border-dashed border-rule p-8 sm:p-10">
      <p className="kicker">Le rapport s&apos;affichera ici</p>
      <p className="mt-3 max-w-lg font-serif text-3xl leading-tight">
        Choisissez une démo, ou collez un email réel. Bouclier l&apos;annote, puis tranche.
      </p>
      <ol className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {steps.map(([title, text], i) => (
          <li key={title} className="grid grid-cols-[2rem_1fr]">
            <span className="font-mono text-[12px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
            <span>
              <span className="block text-[14px] font-medium">{title}</span>
              <span className="block text-[13px] text-ink-3">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
