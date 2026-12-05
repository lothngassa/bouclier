import type { DnsFacts } from "../model/types.ts";

/**
 * Note d'usurpabilité d'un domaine : peut-on envoyer un faux email au nom de cette entreprise ?
 * On ne lit que des enregistrements DNS publics (SPF, DMARC), comme le ferait un fraudeur.
 */

export type Grade = "A" | "B" | "C" | "D" | "E" | "F";

export interface GradeFinding {
  readonly ok: boolean;
  readonly title: string;
  readonly detail: string;
}

export interface DnsFix {
  readonly title: string;
  readonly why: string;
  readonly record: { readonly host: string; readonly type: "TXT"; readonly value: string };
}

export interface DomainGrade {
  readonly domain: string;
  readonly grade: Grade;
  readonly score: number;
  readonly spoofable: boolean;
  readonly headline: string;
  readonly findings: readonly GradeFinding[];
  readonly fixes: readonly DnsFix[];
}

export function gradeFromScore(score: number): Grade {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 45) return "D";
  if (score >= 30) return "E";
  return "F";
}

export function gradeDomain(domain: string, facts: DnsFacts): DomainGrade {
  const { spf, dmarc } = facts;
  let score = 100;
  const findings: GradeFinding[] = [];
  const fixes: DnsFix[] = [];

  if (!spf.present) {
    score -= 35;
    findings.push({
      ok: false,
      title: "Aucune liste d'expéditeurs autorisés (SPF)",
      detail: "Rien n'indique quels serveurs ont le droit d'envoyer vos emails.",
    });
    fixes.push({
      title: "Déclarer vos serveurs d'envoi (SPF)",
      why: "Les messageries pourront refuser les emails envoyés en votre nom depuis d'autres serveurs.",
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
      detail: "Correct : les emails non autorisés sont marqués, mais pas refusés.",
    });
  } else {
    score -= 30;
    findings.push({
      ok: false,
      title: "SPF trop permissif",
      detail: "La règle finale autorise en pratique n'importe quel serveur.",
    });
    fixes.push({
      title: "Durcir votre SPF",
      why: "Terminez votre enregistrement SPF par « -all » pour refuser les serveurs non déclarés.",
      record: {
        host: domain,
        type: "TXT",
        value: spf.record?.replace(/[+?]all\b/i, "-all") ?? "v=spf1 -all",
      },
    });
  }

  if (!dmarc.present) {
    score -= 45;
    findings.push({
      ok: false,
      title: "Aucune politique DMARC",
      detail: "Les messageries ne savent pas quoi faire des faux emails à votre nom : elles les livrent.",
    });
    fixes.push({
      title: "Activer DMARC",
      why: "La protection n°1 contre l'usurpation de votre adresse. Commencez en « quarantine ».",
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
      title: "DMARC en simple observation",
      detail: "Les faux emails à votre nom sont signalés, mais toujours livrés.",
    });
    fixes.push({
      title: "Passer DMARC en protection",
      why: "Après vérification de vos envois légitimes, passez de « none » à « quarantine », puis à « reject ».",
      record: {
        host: `_dmarc.${domain}`,
        type: "TXT",
        value: dmarc.record?.replace(/p\s*=\s*none/i, "p=quarantine") ?? "v=DMARC1; p=quarantine",
      },
    });
  } else if (dmarc.policy === "quarantine") {
    score -= 5;
    findings.push({
      ok: true,
      title: "DMARC en quarantaine",
      detail: "Les faux emails à votre nom finissent en indésirables. Étape suivante : « reject ».",
    });
  } else {
    findings.push({
      ok: true,
      title: "DMARC en rejet",
      detail: "Les faux emails à votre nom sont refusés à l'entrée.",
    });
  }

  const finalScore = Math.max(0, score);
  const spoofable = !dmarc.present || dmarc.policy === "none";
  return {
    domain,
    grade: gradeFromScore(finalScore),
    score: finalScore,
    spoofable,
    headline: spoofable
      ? `N'importe qui peut envoyer un email en se faisant passer pour @${domain}.`
      : `@${domain} est protégé contre l'usurpation.`,
    findings,
    fixes,
  };
}
