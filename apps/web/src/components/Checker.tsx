"use client";

import { useEffect, useRef, useState } from "react";
import type { AnalysisResult, Signal } from "@/lib/analyze";
import { SCENARIOS, type AnalyzeInput } from "@/lib/scenarios";

const EMPTY: AnalyzeInput = {
  supplierName: "",
  supplierDomain: "",
  supplierIban: "",
  from: "",
  replyTo: "",
  subject: "",
  body: "",
  iban: "",
};

const STEPS = [
  "Lecture de l'email et de la facture",
  "Contrôle de l'IBAN et du pays de la banque",
  "Comparaison avec le fournisseur habituel",
  "Vérification du domaine (âge, protections)",
  "Analyse du message par l'IA",
];

type Attachment = { name: string; mediaType: string; data: string };

export default function Checker() {
  const [form, setForm] = useState<AnalyzeInput>(EMPTY);
  const [scenario, setScenario] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900);
    return () => clearInterval(t);
  }, [loading]);

  const set = (k: keyof AnalyzeInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  function loadScenario(id: string) {
    const s = SCENARIOS.find((x) => x.id === id);
    if (!s) return;
    setForm(s.input);
    setScenario(id);
    setAttachment(null);
    setResult(null);
    setError(null);
  }

  async function onFile(file: File | undefined) {
    setError(null);
    if (!file) return setAttachment(null);
    const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) return setError("Format accepté : PDF, PNG, JPG ou WEBP.");
    if (file.size > 3 * 1024 * 1024) return setError("Fichier trop lourd (3 Mo maximum).");
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    setAttachment({ name: file.name, mediaType: file.type, data });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setError(null);
    const minDelay = new Promise((r) => setTimeout(r, 2600)); // laisse le temps de voir le scan
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, attachment: attachment ?? undefined }),
      });
      const data = await res.json();
      await minDelay;
      if (!res.ok) throw new Error(data.error ?? "Erreur inattendue");
      setResult(data);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inattendue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* ---------- Formulaire ---------- */}
      <form onSubmit={submit} className="card space-y-5 p-5 sm:p-6">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">
            Essayer une démo
          </p>
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadScenario(s.id)}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                  scenario === s.id
                    ? "border-brand bg-brand/15 text-white"
                    : "border-white/10 text-white/70 hover:border-white/30 hover:text-white"
                }`}
              >
                {s.label}
                <span className="ml-2 text-[11px] text-white/40">{s.tag}</span>
              </button>
            ))}
          </div>
        </div>

        <fieldset className="space-y-3 rounded-2xl border border-white/8 bg-white/[0.02] p-4">
          <legend className="px-2 text-sm font-semibold text-white/80">Votre fournisseur habituel</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nom">
              <input
                className="field"
                value={form.supplierName}
                onChange={set("supplierName")}
                placeholder="Atelier Dupont"
              />
            </Field>
            <Field label="Son domaine email">
              <input
                className="field"
                value={form.supplierDomain}
                onChange={set("supplierDomain")}
                placeholder="atelier-dupont.fr"
              />
            </Field>
          </div>
          <Field label="IBAN que vous payez d'habitude">
            <input
              className="field font-mono"
              value={form.supplierIban}
              onChange={set("supplierIban")}
              placeholder="FR76 ...."
            />
          </Field>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-semibold text-white/80">L'email reçu</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="De">
              <input
                className="field"
                value={form.from}
                onChange={set("from")}
                placeholder="compta@fournisseur.fr"
              />
            </Field>
            <Field label="Répondre à (si différent)">
              <input
                className="field"
                value={form.replyTo}
                onChange={set("replyTo")}
                placeholder="optionnel"
              />
            </Field>
          </div>
          <Field label="Objet">
            <input className="field" value={form.subject} onChange={set("subject")} />
          </Field>
          <Field label="Message">
            <textarea
              className="field min-h-44 resize-y leading-relaxed"
              value={form.body}
              onChange={set("body")}
              placeholder="Collez ici le contenu de l'email…"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="IBAN demandé (sinon détecté)">
              <input
                className="field font-mono"
                value={form.iban}
                onChange={set("iban")}
                placeholder="auto"
              />
            </Field>
            <Field label="Facture jointe (PDF / photo)">
              <label className="field flex cursor-pointer items-center gap-2 text-white/60 hover:text-white">
                <PaperclipIcon />
                <span className="truncate">{attachment ? attachment.name : "Ajouter un fichier"}</span>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
            </Field>
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={loading}
          className="group relative w-full overflow-hidden rounded-2xl bg-brand px-6 py-4 text-base font-semibold text-white shadow-[0_10px_40px_-10px_rgba(91,140,255,0.7)] transition hover:brightness-110 disabled:opacity-70"
        >
          {loading ? "Analyse en cours…" : "Vérifier avant de payer"}
        </button>
        {error && (
          <p className="rounded-xl border border-stop/40 bg-stop/10 px-4 py-3 text-sm text-stop">{error}</p>
        )}
      </form>

      {/* ---------- Résultat ---------- */}
      <div ref={resultRef} className="scroll-mt-6">
        {loading ? <Scanning step={step} /> : result ? <Result r={result} /> : <Idle />}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-white/50">{label}</span>
      {children}
    </label>
  );
}

function Idle() {
  const items = [
    ["Le compte bancaire", "Clé de contrôle, pays de la banque, changement par rapport à l'IBAN habituel."],
    ["L'expéditeur", "Adresse sosie, messagerie gratuite, réponses détournées."],
    ["Le domaine", "Date de création, protections contre l'usurpation."],
    ["Le message", "L'IA repère l'urgence, la pression et les prétextes de fraudeur."],
  ];
  return (
    <div className="card flex h-full flex-col justify-center p-8">
      <ShieldIcon className="mb-6 h-14 w-14 text-brand" />
      <h2 className="text-2xl font-semibold tracking-tight">Ce que Bouclier vérifie</h2>
      <p className="mt-2 text-white/55">
        Avant chaque virement inhabituel. En quelques secondes. Sans être expert.
      </p>
      <ul className="mt-6 space-y-4">
        {items.map(([t, d]) => (
          <li key={t} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-brand" />
            <span>
              <span className="font-medium">{t}</span>
              <span className="block text-sm text-white/50">{d}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Scanning({ step }: { step: number }) {
  return (
    <div className="card relative overflow-hidden p-8">
      <div className="scanline pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-brand/20 to-transparent" />
      <ShieldIcon className="mb-6 h-14 w-14 animate-pulse text-brand" />
      <h2 className="text-2xl font-semibold tracking-tight">Analyse en cours…</h2>
      <ul className="mt-6 space-y-3">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={`flex items-center gap-3 transition ${i <= step ? "opacity-100" : "opacity-30"}`}
          >
            {i < step ? (
              <span className="grid h-6 w-6 place-items-center rounded-full bg-safe/20 text-safe">✓</span>
            ) : i === step ? (
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            ) : (
              <span className="h-6 w-6 rounded-full border border-white/20" />
            )}
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const VERDICT_STYLE = {
  stop: {
    color: "text-stop",
    bg: "bg-stop",
    ring: "border-stop/50",
    soft: "bg-stop/10",
    label: "FRAUDE PROBABLE",
  },
  vigilance: {
    color: "text-warn",
    bg: "bg-warn",
    ring: "border-warn/50",
    soft: "bg-warn/10",
    label: "À VÉRIFIER",
  },
  ok: { color: "text-safe", bg: "bg-safe", ring: "border-safe/50", soft: "bg-safe/10", label: "RAS" },
} as const;

const SEVERITY = {
  critical: { label: "Critique", cls: "bg-stop/15 text-stop border-stop/30" },
  high: { label: "Élevé", cls: "bg-warn/15 text-warn border-warn/30" },
  medium: { label: "Moyen", cls: "bg-yellow-300/10 text-yellow-200 border-yellow-200/20" },
  low: { label: "Info", cls: "bg-white/5 text-white/60 border-white/10" },
  ok: { label: "OK", cls: "bg-safe/15 text-safe border-safe/30" },
} as const;

const CATEGORY_LABEL: Record<Signal["category"], string> = {
  iban: "Compte bancaire",
  expediteur: "Expéditeur",
  domaine: "Domaine",
  message: "Message",
};

function Result({ r }: { r: AnalysisResult }) {
  const v = VERDICT_STYLE[r.verdict];
  const alerts = r.signals
    .filter((s) => s.severity !== "ok" && s.severity !== "low")
    .sort((a, b) => b.points - a.points);
  const good = r.signals.filter((s) => s.severity === "ok" || s.severity === "low");
  const simulated = r.signals.some((s) => s.simulated);

  return (
    <div className="space-y-4">
      <div className={`card slam relative overflow-hidden border-2 p-6 sm:p-8 ${v.ring}`}>
        <div className={`absolute inset-0 opacity-[0.12] ${v.bg}`} />
        <div className="relative flex items-center gap-6">
          <Gauge score={r.score} verdict={r.verdict} />
          <div className="min-w-0">
            <p className={`text-xs font-bold tracking-[0.25em] ${v.color}`}>{v.label}</p>
            <h2 className={`mt-1 text-3xl font-black tracking-tight sm:text-4xl ${v.color}`}>{r.headline}</h2>
            {r.iban && (
              <p className="mt-2 truncate font-mono text-sm text-white/60">
                {r.iban.formatted} · {r.iban.countryName}
                {r.iban.bankName ? ` · ${r.iban.bankName}` : ""}
              </p>
            )}
          </div>
        </div>
        <p className="relative mt-5 text-lg leading-relaxed text-white/85">{r.summary}</p>
      </div>

      <div className="card fade-up p-6" style={{ animationDelay: "0.15s" }}>
        <h3 className="text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">
          Que faire maintenant
        </h3>
        <ol className="mt-4 space-y-3">
          {r.actions.map((a, i) => (
            <li key={a} className="flex gap-3">
              <span
                className={`grid h-7 w-7 flex-none place-items-center rounded-full text-sm font-bold text-black ${v.bg}`}
              >
                {i + 1}
              </span>
              <span className="pt-0.5">{a}</span>
            </li>
          ))}
        </ol>
      </div>

      {alerts.length > 0 && (
        <div className="card fade-up p-6" style={{ animationDelay: "0.3s" }}>
          <h3 className="text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">
            {alerts.length} signal{alerts.length > 1 ? "aux" : ""} d&apos;alerte
          </h3>
          <ul className="mt-4 space-y-3">
            {alerts.map((s, i) => (
              <SignalRow key={i} s={s} />
            ))}
          </ul>
        </div>
      )}

      {good.length > 0 && (
        <div className="card fade-up p-6" style={{ animationDelay: "0.45s" }}>
          <h3 className="text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">Points vérifiés</h3>
          <ul className="mt-4 space-y-3">
            {good.map((s, i) => (
              <SignalRow key={i} s={s} />
            ))}
          </ul>
        </div>
      )}

      <p className="px-2 text-xs text-white/35">
        Analyse en {(r.durationMs / 1000).toFixed(1)} s ·{" "}
        {r.ai.used ? "message analysé par Claude (IA)" : (r.ai.note ?? "analyse par règles")}
        {simulated && " · données DNS simulées pour ce scénario fictif"}
      </p>
    </div>
  );
}

function SignalRow({ s }: { s: Signal }) {
  const sev = SEVERITY[s.severity];
  return (
    <li className="flex gap-3">
      <span
        className={`mt-0.5 h-fit flex-none rounded-md border px-2 py-0.5 text-[11px] font-semibold ${sev.cls}`}
      >
        {sev.label}
      </span>
      <div className="min-w-0">
        <p className="font-medium">
          {s.title}
          <span className="ml-2 text-xs font-normal text-white/35">
            {CATEGORY_LABEL[s.category]}
            {s.source === "ia" ? " · IA" : ""}
            {s.simulated ? " · simulé" : ""}
          </span>
        </p>
        <p className="text-sm text-white/55">{s.detail}</p>
      </div>
    </li>
  );
}

function Gauge({ score, verdict }: { score: number; verdict: AnalysisResult["verdict"] }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      setShown(Math.round(score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const r = 42;
  const c = 2 * Math.PI * r;
  const color =
    verdict === "stop"
      ? "var(--color-stop)"
      : verdict === "vigilance"
        ? "var(--color-warn)"
        : "var(--color-safe)";
  return (
    <div className={`relative h-28 w-28 flex-none rounded-full ${verdict === "stop" ? "pulse-stop" : ""}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-3xl font-black tabular-nums" style={{ color }}>
            {shown}
          </div>
          <div className="-mt-1 text-[10px] tracking-widest text-white/40 uppercase">risque</div>
        </div>
      </div>
    </div>
  );
}

export function ShieldIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" />
      <path d="M8.5 12l2.5 2.5 4.5-5" />
    </svg>
  );
}

function PaperclipIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4 flex-none"
      aria-hidden
    >
      <path d="M21 11.5l-8.6 8.6a5 5 0 01-7.1-7.1l8.6-8.6a3.5 3.5 0 015 5l-8.6 8.6a2 2 0 01-2.8-2.8l7.9-7.9" />
    </svg>
  );
}
