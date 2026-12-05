"use client";

import { useState } from "react";
import Checker, { ShieldIcon } from "./Checker";
import DomainCheck from "./DomainCheck";

const TABS = [
  { id: "paiement", label: "Vérifier un paiement" },
  { id: "domaine", label: "Mon domaine est-il usurpable ?" },
] as const;

export default function Home() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("paiement");

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldIcon className="h-8 w-8 text-brand" />
          <span className="text-xl font-bold tracking-tight">Bouclier</span>
          <span className="ml-1 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-white/50">
            anti-fraude PME
          </span>
        </div>
        <nav className="flex rounded-full border border-white/10 bg-white/[0.03] p-1 text-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 transition ${tab === t.id ? "bg-white text-black" : "text-white/60 hover:text-white"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <section className="py-10 sm:py-14">
        {tab === "paiement" ? (
          <>
            <h1 className="max-w-3xl text-4xl leading-[1.05] font-black tracking-tight sm:text-6xl">
              Avant de payer,
              <br />
              <span className="bg-gradient-to-r from-brand to-safe bg-clip-text text-transparent">
                vérifiez le RIB.
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-white/60">
              La fraude au faux RIB vise d&apos;abord les PME, qui n&apos;ont pas d&apos;expert sécurité.
              Collez l&apos;email reçu : Bouclier vérifie l&apos;expéditeur, le domaine et le compte bancaire
              en quelques secondes.
            </p>
          </>
        ) : (
          <h1 className="max-w-3xl text-4xl leading-[1.05] font-black tracking-tight sm:text-6xl">
            Et si le fraudeur,
            <br />
            <span className="bg-gradient-to-r from-stop to-warn bg-clip-text text-transparent">
              c&apos;était « vous » ?
            </span>
          </h1>
        )}
      </section>

      {tab === "paiement" ? <Checker /> : <DomainCheck />}

      <footer className="mt-16 text-center text-xs text-white/30">
        Bouclier ne réalise que des vérifications passives sur des informations publiques. Bouclier ne stocke
        aucune donnée.
      </footer>
    </main>
  );
}
