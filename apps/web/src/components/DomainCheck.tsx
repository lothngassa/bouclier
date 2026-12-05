"use client";

import { useState } from "react";
import type { DomainGrade } from "@/lib/grade";

const GRADE_COLOR: Record<DomainGrade["grade"], string> = {
  A: "var(--color-safe)",
  B: "var(--color-safe)",
  C: "var(--color-warn)",
  D: "var(--color-warn)",
  E: "var(--color-stop)",
  F: "var(--color-stop)",
};

export default function DomainCheck() {
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DomainGrade | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/domain?d=${encodeURIComponent(domain)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur inattendue");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inattendue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <form onSubmit={submit} className="card p-6 sm:p-8">
        <h2 className="text-2xl font-semibold tracking-tight">Peut-on envoyer un faux email à votre nom ?</h2>
        <p className="mt-2 text-white/55">
          Entrez le site ou le domaine email de votre entreprise. On vérifie uniquement des informations
          publiques, comme le ferait un fraudeur.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            className="field flex-1 !py-3.5 !text-base"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="monentreprise.fr"
            autoComplete="off"
            spellCheck={false}
          />
          <button
            disabled={loading || !domain.trim()}
            className="rounded-xl bg-brand px-6 py-3.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Vérification…" : "Tester mon domaine"}
          </button>
        </div>
        {error && (
          <p className="mt-4 rounded-xl border border-stop/40 bg-stop/10 px-4 py-3 text-sm text-stop">
            {error}
          </p>
        )}
      </form>

      {result && (
        <>
          <div className="card slam flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
            <div
              className="grid h-32 w-32 flex-none place-items-center rounded-3xl border-4 text-7xl font-black"
              style={{
                color: GRADE_COLOR[result.grade],
                borderColor: GRADE_COLOR[result.grade],
                boxShadow: `0 0 60px -10px ${GRADE_COLOR[result.grade]}`,
              }}
            >
              {result.grade}
            </div>
            <div>
              <p className="font-mono text-sm text-white/50">@{result.domain}</p>
              <h3
                className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: GRADE_COLOR[result.grade] }}
              >
                {result.headline}
              </h3>
              {result.spoofable && (
                <p className="mt-2 text-white/60">
                  Un fraudeur peut écrire à vos clients avec votre vraie adresse et leur envoyer un faux RIB.
                  Ils n&apos;y verront que du feu.
                </p>
              )}
            </div>
          </div>

          <div className="card fade-up p-6">
            <h4 className="text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">Diagnostic</h4>
            <ul className="mt-4 space-y-3">
              {result.findings.map((f) => (
                <li key={f.title} className="flex gap-3">
                  <span
                    className={`grid h-6 w-6 flex-none place-items-center rounded-full text-sm ${f.ok ? "bg-safe/20 text-safe" : "bg-stop/20 text-stop"}`}
                  >
                    {f.ok ? "✓" : "✕"}
                  </span>
                  <span>
                    <span className="font-medium">{f.title}</span>
                    <span className="block text-sm text-white/55">{f.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {result.fixes.length > 0 && (
            <div className="card fade-up p-6" style={{ animationDelay: "0.15s" }}>
              <h4 className="text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">
                À corriger cette semaine (10 min chacun)
              </h4>
              <ol className="mt-4 space-y-5">
                {result.fixes.map((f, i) => (
                  <li key={f.title} className="flex gap-3">
                    <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand text-sm font-bold">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{f.title}</p>
                      <p className="text-sm text-white/55">{f.why}</p>
                      {f.record && <DnsRecord {...f.record} />}
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-xs text-white/40">
                À transmettre à votre prestataire informatique ou à ajouter dans l&apos;espace DNS de votre
                hébergeur (OVH, Gandi, Ionos…).
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DnsRecord({ host, type, value }: { host: string; type: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-black/40 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-white/40">
        <span>
          {type} · {host}
        </span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="text-brand hover:underline"
        >
          {copied ? "Copié ✓" : "Copier"}
        </button>
      </div>
      <div className="px-3 py-2 break-all text-white/80">{value}</div>
    </div>
  );
}
