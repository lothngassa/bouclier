import type { DomainFacts } from "./dns";

export type Finding = { ok: boolean; title: string; detail: string };
export type Fix = { title: string; why: string; record?: { host: string; type: string; value: string } };

export type DomainGrade = {
  domain: string;
  grade: "A" | "B" | "C" | "D" | "E" | "F";
  score: number;
  spoofable: boolean;
  headline: string;
  findings: Finding[];
  fixes: Fix[];
  facts: DomainFacts;
};

export function gradeDomain(facts: DomainFacts): DomainGrade {
  const { domain, spf, dmarc, mx } = facts;
  let score = 100;
  const findings: Finding[] = [];
  const fixes: Fix[] = [];

  // SPF : qui a le droit d'envoyer des emails pour ce domaine.
  if (!spf.present) {
    score -= 35;
    findings.push({
      ok: false,
      title: "Pas de liste d'expéditeurs autorisés (SPF)",
      detail: "Rien n'indique quels serveurs ont le droit d'envoyer vos emails.",
    });
    fixes.push({
      title: "Déclarer vos serveurs d'envoi (SPF)",
      why: "Les messageries pourront rejeter les emails envoyés en votre nom par d'autres serveurs.",
      record: { host: domain, type: "TXT", value: "v=spf1 include:<votre-fournisseur-email> -all" },
    });
  } else if (spf.policy === "strict") {
    findings.push({
      ok: true,
      title: "SPF strict",
      detail: "Seuls vos serveurs déclarés peuvent envoyer vos emails.",
    });
  } else if (spf.policy === "soft") {
    score -= 5;
    findings.push({
      ok: true,
      title: "SPF souple (~all)",
      detail: "Correct, mais les emails non autorisés sont seulement marqués, pas rejetés.",
    });
  } else {
    score -= 30;
    findings.push({
      ok: false,
      title: "SPF trop permissif",
      detail: `La règle « ${spf.policy === "open" ? "+all" : "?all"} » autorise en pratique n'importe qui.`,
    });
    fixes.push({
      title: "Durcir votre SPF",
      why: "Terminez votre enregistrement SPF par « -all » ou « ~all ».",
      record: {
        host: domain,
        type: "TXT",
        value: spf.record?.replace(/[+?]all/i, "-all") ?? "v=spf1 ... -all",
      },
    });
  }

  // DMARC : que faire des emails qui usurpent le domaine.
  if (!dmarc.present) {
    score -= 45;
    findings.push({
      ok: false,
      title: "Aucune politique DMARC",
      detail: "Les messageries ne savent pas quoi faire des faux emails à votre nom : elles les livrent.",
    });
    fixes.push({
      title: "Activer DMARC",
      why: "C'est la protection n°1 contre l'usurpation de votre adresse. Commencez en « quarantine ».",
      record: {
        host: `_dmarc.${domain}`,
        type: "TXT",
        value: `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}`,
      },
    });
  } else if (dmarc.policy === "none") {
    score -= 30;
    findings.push({
      ok: false,
      title: "DMARC en simple observation (p=none)",
      detail: "Les faux emails à votre nom sont signalés mais toujours livrés.",
    });
    fixes.push({
      title: "Passer DMARC en protection",
      why: "Une fois vos envois légitimes vérifiés, passez de « none » à « quarantine » puis « reject ».",
      record: {
        host: `_dmarc.${domain}`,
        type: "TXT",
        value: dmarc.record?.replace(/p\s*=\s*none/i, "p=quarantine") ?? `v=DMARC1; p=quarantine`,
      },
    });
  } else if (dmarc.policy === "quarantine") {
    score -= 5;
    findings.push({
      ok: true,
      title: "DMARC en quarantaine",
      detail: "Les faux emails à votre nom finissent en spam. Étape suivante : « reject ».",
    });
  } else {
    findings.push({
      ok: true,
      title: "DMARC en rejet",
      detail: "Les faux emails à votre nom sont refusés. Excellent.",
    });
  }

  if (!mx) {
    findings.push({
      ok: true,
      title: "Pas de serveur de réception (MX)",
      detail: "Ce domaine ne reçoit pas d'emails.",
    });
  }

  score = Math.max(0, score);
  const grade =
    score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 45 ? "D" : score >= 30 ? "E" : "F";
  const spoofable = !dmarc.present || dmarc.policy === "none";

  return {
    domain,
    grade,
    score,
    spoofable,
    headline: spoofable
      ? `N'importe qui peut envoyer un email en se faisant passer pour @${domain}.`
      : `@${domain} est bien protégé contre l'usurpation.`,
    findings,
    fixes,
    facts,
  };
}
