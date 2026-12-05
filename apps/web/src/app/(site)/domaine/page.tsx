import type { Metadata } from "next";
import { DomainGrader } from "@/features/domain-grade/domain-grader";

export const metadata: Metadata = {
  title: "Votre domaine est-il usurpable ?",
  description:
    "Testez si un fraudeur peut envoyer des emails au nom de votre entreprise. Note de A à F et correctifs DNS prêts à copier.",
};

export default function DomainePage() {
  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8">
      <p className="kicker">Test d&apos;usurpation</p>
      <h1 className="mt-3 max-w-3xl font-serif text-5xl leading-[1.02] tracking-tight sm:text-6xl">
        Un fraudeur peut-il écrire <em className="text-ink-3">en votre nom</em> ?
      </h1>
      <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-2">
        Bouclier lit les mêmes enregistrements publics qu&apos;un fraudeur (SPF et DMARC) et vous donne une
        note, avec les correctifs exacts à transmettre à votre prestataire. Rien n&apos;est envoyé à votre
        domaine.
      </p>
      <div className="mt-10">
        <DomainGrader />
      </div>
    </div>
  );
}
