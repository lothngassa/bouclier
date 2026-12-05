"use client";

import { type Category, type EmailInput, parseEmailAddress, parseRawEmail, toDomain } from "@bouclier/core";
import { SCENARIO_REQUESTS } from "@bouclier/core/demo";
import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRightIcon, ReportIcon } from "@/components/ui/icons";
import { VERDICT_HEADLINE, VERDICT_LABEL } from "@/features/overview/parts";
import { cn } from "@/lib/cn";
import { ActionPlan } from "./action-plan";
import styles from "./atelier.module.css";
import { DomainAge } from "./domain-age";
import { EmailDocument } from "./email-document";
import { FindingsTable } from "./findings-table";
import { annotationsOf } from "./highlight";
import { IbanCompare } from "./iban-compare";
import { EditIcon, PaperclipIcon, RefreshIcon } from "./icons";
import { LookalikeDiff } from "./lookalike-diff";
import { CATEGORY_LABEL, CATEGORY_ORDER, isAlert, maskIban, plural } from "./report-text";
import { RiskBreakdown } from "./risk-breakdown";
import { StageTrail } from "./stage-trail";
import { useAnalysis } from "./use-analysis";
import { CATEGORY_ICON, VerdictHero } from "./verdict-panel";

type Attachment = {
  name: string;
  mediaType: "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
  data: string;
};

type ScenarioId = (typeof SCENARIOS)[number]["id"];

/** La demande telle qu'elle a été envoyée : le rapport s'y réfère, même si la saisie change ensuite. */
interface Submitted {
  readonly supplierName: string;
  readonly supplierDomain: string;
  readonly supplierIban: string;
  readonly email: EmailInput;
  readonly iban: string;
}

const SCENARIOS = [
  { id: "fakeSupplier", n: "01", title: "Le faux fournisseur", tag: "Domaine sosie, compte à l'étranger" },
  { id: "hijackedMailbox", n: "02", title: "La boîte mail piratée", tag: "L'angle mort des banques" },
  { id: "genuineInvoice", n: "03", title: "La vraie facture", tag: "Tout est en ordre" },
] as const;

const CHECKS: Record<Category, string> = {
  iban: "Clé de contrôle, pays, changement par rapport à votre référentiel.",
  sender: "Adresse sosie, messagerie gratuite, réponses détournées, authentification.",
  domain: "Existence, date de création, protections contre l'usurpation.",
  message: "Urgence, dissuasion d'appeler, prétextes : la signature des fraudeurs.",
};

const EMPTY_SUPPLIER = { name: "", domain: "", iban: "" };
const EMPTY_EMAIL = { from: "", replyTo: "", subject: "", body: "" };
const ACCEPTED = ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const;
const MAX_ATTACHMENT = 3 * 1024 * 1024;

/** Contenu d'un fichier en base 64, sans l'en-tête « data: » que FileReader ajoute. */
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(reader.error ?? new Error("Lecture du fichier impossible."));
    reader.readAsDataURL(file);
  });
}

function Field({ label, hint, children }: Readonly<{ label: string; hint?: string; children: ReactNode }>) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>
        {label}
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function BlockHead({
  n,
  id,
  title,
  children,
}: Readonly<{ n: string; id: string; title: string; children?: ReactNode }>) {
  return (
    <div className={styles.blockHead}>
      <span className={styles.step} aria-hidden="true">
        {n}
      </span>
      <h2 id={id} className={styles.blockTitle}>
        {title}
      </h2>
      {children}
    </div>
  );
}

/** Avant toute analyse : les quatre contrôles que Bouclier va mener. */
function ChecksPreview() {
  return (
    <section className={cn(styles.preview, "no-print")} aria-labelledby="preview-title">
      <p id="preview-title" className={styles.previewLead}>
        Choisissez une démo, ou collez un email réel. Bouclier l&apos;annote, puis tranche.
      </p>
      <ol className={styles.previewList}>
        {CATEGORY_ORDER.map((category, i) => {
          const Icon = CATEGORY_ICON[category];
          return (
            <li key={category}>
              <span className={styles.previewIcon} aria-hidden="true">
                <Icon />
              </span>
              <span className={styles.previewNumber} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={styles.previewName}>{CATEGORY_LABEL[category]}</span>
              <span className={styles.previewText}>{CHECKS[category]}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Workbench() {
  const [supplier, setSupplier] = useState(EMPTY_SUPPLIER);
  const [email, setEmail] = useState(EMPTY_EMAIL);
  const [iban, setIban] = useState("");
  const [mode, setMode] = useState<"fields" | "raw">("fields");
  const [raw, setRaw] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [scenario, setScenario] = useState<ScenarioId | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [editing, setEditing] = useState(true);
  const [submitted, setSubmitted] = useState<Submitted | null>(null);
  const { state, run, reset } = useAnalysis();

  const trailRef = useRef<HTMLOListElement>(null);
  const verdictRef = useRef<HTMLHeadingElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const focusNameRef = useRef(false);

  const report = state.report;
  const running = state.phase === "running";
  const showForm = editing || state.phase === "idle" || state.phase === "error";
  const annotations = useMemo(() => annotationsOf(state.findings), [state.findings]);

  // La saisie se replie à l'envoi : le focus suit le contenu qui la remplace (trajet, puis verdict).
  useEffect(() => {
    if (state.phase === "error") submitRef.current?.focus();
    if (editing) return;
    if (state.phase === "running") trailRef.current?.focus();
    if (state.phase === "done") verdictRef.current?.focus();
  }, [state.phase, editing]);

  useEffect(() => {
    if (showForm && focusNameRef.current) {
      focusNameRef.current = false;
      nameRef.current?.focus();
    }
  }, [showForm]);

  function loadScenario(id: ScenarioId) {
    const s = SCENARIO_REQUESTS[id];
    setSupplier({ name: s.supplier.name, domain: s.supplier.domain, iban: s.supplier.iban });
    setEmail({ ...EMPTY_EMAIL, ...s.email });
    setIban("");
    setMode("fields");
    setAttachment(null);
    setScenario(id);
    setEditing(true);
    reset();
  }

  function editRequest() {
    focusNameRef.current = true;
    setEditing(true);
  }

  function startOver() {
    setSupplier(EMPTY_SUPPLIER);
    setEmail(EMPTY_EMAIL);
    setIban("");
    setMode("fields");
    setRaw("");
    setAttachment(null);
    setScenario(null);
    setFileError(null);
    setSubmitted(null);
    focusNameRef.current = true;
    setEditing(true);
    reset();
  }

  async function onAttachment(file: File | undefined) {
    setFileError(null);
    if (!file) return setAttachment(null);
    const type = ACCEPTED.find((t) => t === file.type);
    if (!type) return setFileError("Formats acceptés : PDF, PNG, JPG, WEBP.");
    if (file.size > MAX_ATTACHMENT) return setFileError("3 Mo au maximum.");
    try {
      setAttachment({ name: file.name, mediaType: type, data: await readBase64(file) });
    } catch {
      setFileError("Ce fichier n'a pas pu être lu.");
    }
  }

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (running) return;
    setSubmitted({
      supplierName: supplier.name.trim(),
      supplierDomain: supplier.domain.trim(),
      supplierIban: supplier.iban.trim(),
      email: mode === "raw" && raw.trim() ? parseRawEmail(raw) : email,
      iban: iban.trim(),
    });
    setEditing(false);
    void run({
      supplier: Object.fromEntries(Object.entries(supplier).filter(([, v]) => v.trim())),
      ...(mode === "raw" ? { rawEmail: raw } : { email: { ...email, replyTo: email.replyTo || undefined } }),
      ...(iban.trim() ? { iban } : {}),
      ...(attachment ? { attachment } : {}),
    });
  }

  const lookalike = report?.findings.find((f) => f.ruleId === "BCL-SND-001" && isAlert(f));
  const referenceDomain = submitted?.supplierDomain ? toDomain(submitted.supplierDomain) : null;
  const candidateDomain = report?.sender ? (report.sender.unicodeDomain ?? report.sender.domain) : null;
  const showLookalike = Boolean(lookalike && referenceDomain && candidateDomain);
  const showIban = Boolean(report?.iban && submitted?.supplierIban);
  const showAge = Boolean(report?.domain?.registeredAt);
  const proofs: Record<Category, string> = {
    iban: showIban ? "preuve-iban" : "journal",
    sender: showLookalike ? "preuve-sender" : "preuve-message",
    domain: showAge ? "preuve-domain" : "journal",
    message: "preuve-message",
  };

  const announcement =
    running && !editing
      ? "Analyse en cours."
      : report && !showForm
        ? `Verdict : ${VERDICT_LABEL[report.verdict]}. ${VERDICT_HEADLINE[report.verdict]} Indice de risque ${report.score} sur 100.`
        : "";

  return (
    <div className={styles.atelier}>
      <h1 className={styles.title}>
        Montrez-nous la demande. <span>Avant de payer.</span>
      </h1>
      <p className="sr-only" role="status">
        {announcement}
      </p>

      {(showForm || running) && (
        <div className={cn(styles.demos, "no-print")} role="group" aria-label="Scénarios de démonstration">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={styles.demo}
              aria-pressed={scenario === s.id}
              onClick={() => loadScenario(s.id)}
            >
              <span className={styles.demoNumber}>Démo {s.n}</span>
              <span className={styles.demoTitle}>{s.title}</span>
              <span className={styles.demoTag}>{s.tag}</span>
              <span className={styles.demoGo} aria-hidden="true">
                <ArrowRightIcon />
              </span>
            </button>
          ))}
        </div>
      )}

      {showForm ? (
        <>
          <form
            className={cn(styles.form, "no-print")}
            onSubmit={submit}
            onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && submit()}
            aria-label="Demande de paiement à analyser"
          >
            <fieldset className={styles.block} aria-labelledby="bloc-fournisseur">
              <BlockHead n="01" id="bloc-fournisseur" title="Votre fournisseur de référence" />
              <Field label="Nom">
                <input
                  ref={nameRef}
                  className={styles.input}
                  value={supplier.name}
                  onChange={(e) => setSupplier({ ...supplier, name: e.target.value })}
                  placeholder="Atelier Dupont"
                />
              </Field>
              <Field label="Domaine email habituel">
                <input
                  className={cn(styles.input, styles.mono)}
                  value={supplier.domain}
                  onChange={(e) => setSupplier({ ...supplier, domain: e.target.value })}
                  placeholder="atelier-dupont.fr"
                  spellCheck={false}
                />
              </Field>
              <Field label="IBAN payé d'habitude">
                <input
                  className={cn(styles.input, styles.mono)}
                  value={supplier.iban}
                  onChange={(e) => setSupplier({ ...supplier, iban: e.target.value })}
                  placeholder="FR76 …"
                  spellCheck={false}
                />
              </Field>
            </fieldset>

            <fieldset className={cn(styles.block, styles.message)} aria-labelledby="bloc-message">
              <BlockHead n="02" id="bloc-message" title="Le message reçu">
                <div className={styles.segmented} role="group" aria-label="Forme du message">
                  {(["fields", "raw"] as const).map((m) => (
                    <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
                      {m === "fields" ? "Champs" : "Email original"}
                    </button>
                  ))}
                </div>
              </BlockHead>
              {mode === "fields" ? (
                <>
                  <Field label="De">
                    <input
                      className={cn(styles.input, styles.mono)}
                      value={email.from}
                      onChange={(e) => setEmail({ ...email, from: e.target.value })}
                      placeholder="compta@fournisseur.fr"
                      spellCheck={false}
                    />
                  </Field>
                  <Field label="Répondre à" hint="si différent">
                    <input
                      className={cn(styles.input, styles.mono)}
                      value={email.replyTo}
                      onChange={(e) => setEmail({ ...email, replyTo: e.target.value })}
                      spellCheck={false}
                    />
                  </Field>
                  <Field label="Objet">
                    <input
                      className={styles.input}
                      value={email.subject}
                      onChange={(e) => setEmail({ ...email, subject: e.target.value })}
                    />
                  </Field>
                  <Field label="Message">
                    <textarea
                      className={cn(styles.input, styles.area)}
                      value={email.body}
                      onChange={(e) => setEmail({ ...email, body: e.target.value })}
                      placeholder="Collez le texte de l'email…"
                    />
                  </Field>
                </>
              ) : (
                <Field label="Email original" hint="Gmail : ⋮ puis « Afficher l'original »">
                  <textarea
                    className={cn(styles.input, styles.area, styles.areaRaw)}
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    placeholder={"Return-Path: …\nAuthentication-Results: …\nFrom: …"}
                    spellCheck={false}
                  />
                </Field>
              )}
            </fieldset>

            <fieldset className={styles.block} aria-labelledby="bloc-paiement">
              <BlockHead n="03" id="bloc-paiement" title="Le paiement demandé" />
              <div className={styles.pair}>
                <Field label="IBAN demandé" hint="sinon détecté">
                  <input
                    className={cn(styles.input, styles.mono)}
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    placeholder="auto"
                    spellCheck={false}
                  />
                </Field>
                <Field label="Facture jointe">
                  <span className={cn(styles.input, styles.file)}>
                    <PaperclipIcon />
                    <span>{attachment?.name ?? "PDF ou photo"}</span>
                    <input
                      type="file"
                      accept={ACCEPTED.join(",")}
                      onChange={(e) => void onAttachment(e.target.files?.[0])}
                    />
                  </span>
                </Field>
              </div>
              {fileError && (
                <p className={styles.error} role="alert">
                  {fileError}
                </p>
              )}
              <button
                ref={submitRef}
                type="submit"
                className={styles.submit}
                disabled={running}
                aria-keyshortcuts="Control+Enter"
              >
                <span>{running ? "Analyse en cours…" : "Analyser la demande"}</span>
                <kbd aria-hidden="true">Ctrl ↵</kbd>
              </button>
              {state.error && (
                <p className={styles.error} role="alert">
                  {state.error}
                </p>
              )}
            </fieldset>
          </form>
          <ChecksPreview />
        </>
      ) : (
        submitted && (
          <div className={cn(styles.summary, "no-print")}>
            <span className={styles.summaryLabel}>Demande analysée</span>
            {submitted.supplierName && <span className={styles.summaryName}>{submitted.supplierName}</span>}
            <span className={styles.summaryCode}>
              {report?.sender?.address ??
                parseEmailAddress(submitted.email.from)?.address ??
                submitted.email.from}
            </span>
            {report?.iban && <span className={styles.summaryCode}>{maskIban(report.iban.formatted)}</span>}
            <button type="button" className={styles.ghost} onClick={editRequest}>
              <EditIcon />
              Modifier la demande
            </button>
          </div>
        )
      )}

      {!showForm && (running || report) && (
        <StageTrail ref={trailRef} stages={state.stages} compact={Boolean(report)} />
      )}

      {!showForm && report && submitted && (
        <>
          <VerdictHero report={report} proofs={proofs} headingRef={verdictRef} />
          <ActionPlan actions={report.actions} />

          <section className={styles.proofsSection} aria-labelledby="proofs-title">
            <div className={styles.sectionHead}>
              <h2 id="proofs-title" className={styles.h2}>
                Pourquoi ce verdict
              </h2>
              <span className={styles.aside}>
                {plural(report.findings.length, "constat")}, chacun relié à sa règle publique
              </span>
            </div>
            <div className={styles.proofs}>
              <div className={styles.pairCards}>
                {showLookalike && lookalike && referenceDomain && candidateDomain && (
                  <LookalikeDiff
                    reference={referenceDomain}
                    candidate={candidateDomain}
                    finding={lookalike}
                  />
                )}
                {showIban && report.iban && (
                  <IbanCompare reference={submitted.supplierIban} requested={report.iban} />
                )}
              </div>
              {report.domain && <DomainAge domain={report.domain} now={new Date()} />}
              <RiskBreakdown report={report} />
              <EmailDocument
                email={submitted.email}
                iban={submitted.iban || undefined}
                annotations={annotations}
              />
              <FindingsTable findings={report.findings} />
            </div>
          </section>

          <div className={styles.footer}>
            <span className={styles.mono}>
              Moteur v{report.meta.engineVersion},{" "}
              {report.meta.reviewer === "ai"
                ? "message relu par Claude"
                : (report.meta.reviewerNote ?? "règles déterministes")}
            </span>
            <span className={cn(styles.footerActions, "no-print")}>
              <button type="button" className={styles.ghost} onClick={startOver}>
                <RefreshIcon />
                Analyser une autre demande
              </button>
              <button
                type="button"
                className={cn(styles.ghost, styles.ghostBrand)}
                onClick={() => window.print()}
              >
                <ReportIcon />
                Imprimer le rapport
              </button>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
