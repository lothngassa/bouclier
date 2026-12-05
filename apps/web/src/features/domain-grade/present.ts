import type { DnsFacts, DomainGrade, GradeFinding } from "@bouclier/core";

/**
 * Mise en forme du test de domaine, sans React : ce que montre chaque carte (SPF, DMARC, MX),
 * le texte copié pour le prestataire et la lecture des erreurs de l'API. Testé à part.
 */

export type GradeResult = DomainGrade & { readonly facts: DnsFacts };

/** ok : protège ; ko : à corriger ; info : constat sans effet sur la note. */
export type CheckTone = "ok" | "ko" | "info";

export interface CheckCard {
  readonly key: "spf" | "dmarc" | "mx";
  readonly name: string;
  readonly role: string;
  readonly tone: CheckTone;
  readonly status: string;
  readonly title: string;
  readonly detail: string;
  /** Enregistrement lu tel quel, ou null s'il n'y en a pas. */
  readonly record: string | null;
}

const SPF_STATUS = { strict: "Strict", soft: "Souple", neutral: "Permissif", open: "Permissif" } as const;
const DMARC_STATUS = { reject: "Rejet", quarantine: "Quarantaine", none: "Observation" } as const;

const toneOf = (finding: GradeFinding | undefined): CheckTone => (finding?.ok ? "ok" : "ko");

/** Le moteur rend toujours le constat SPF puis le constat DMARC ; on les retrouve par leur titre. */
function findingFor(result: GradeResult, marker: "SPF" | "DMARC"): GradeFinding | undefined {
  return result.findings.find((f) => f.title.includes(marker)) ?? result.findings[marker === "SPF" ? 0 : 1];
}

export function checkCards(result: GradeResult): readonly CheckCard[] {
  const { spf, dmarc, mx } = result.facts;
  const spfFinding = findingFor(result, "SPF");
  const dmarcFinding = findingFor(result, "DMARC");
  return [
    {
      key: "spf",
      name: "SPF",
      role: "Serveurs autorisés à envoyer",
      tone: toneOf(spfFinding),
      status: spf.present && spf.policy ? SPF_STATUS[spf.policy] : "Absent",
      title: spfFinding?.title ?? "SPF",
      detail: spfFinding?.detail ?? "",
      record: spf.record ?? null,
    },
    {
      key: "dmarc",
      name: "DMARC",
      role: "Consigne aux messageries",
      tone: toneOf(dmarcFinding),
      status: dmarc.present && dmarc.policy ? DMARC_STATUS[dmarc.policy] : "Absent",
      title: dmarcFinding?.title ?? "DMARC",
      detail: dmarcFinding?.detail ?? "",
      record: dmarc.record ?? null,
    },
    {
      key: "mx",
      name: "MX",
      role: "Réception des emails",
      tone: "info",
      status: mx ? "Présent" : "Absent",
      title: mx ? "Le domaine reçoit des emails" : "Le domaine ne reçoit pas d'emails",
      detail: mx
        ? "Des serveurs de réception sont déclarés. Information seule : elle ne change pas la note."
        : "Aucun serveur de réception déclaré. Information seule : elle ne change pas la note.",
      record: mx ? "MX déclaré" : null,
    },
  ];
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

/** « 2 correctifs à transmettre à votre prestataire », sans point final. */
export function fixesHeading(count: number): string {
  return count
    ? `${plural(count, "correctif")} à transmettre à votre prestataire`
    : "Aucun correctif nécessaire";
}

/** Message prêt à coller dans un email au prestataire : chaque correctif, hôte, type et valeur. */
export function fixesMessage(result: GradeResult): string {
  const lines = [`Correctifs DNS pour ${result.domain}, relevés par Bouclier`, ""];
  result.fixes.forEach((fix, i) => {
    lines.push(
      `${i + 1}. ${fix.title}`,
      `   ${fix.why}`,
      `   Hôte : ${fix.record.host}`,
      `   Type : ${fix.record.type}`,
      `   Valeur : ${fix.record.value}`,
      "",
    );
  });
  return lines.join("\n").trimEnd();
}

/** Heure de lecture affichée sous la note : « 21 h 07 ». */
export function readTime(date: Date): string {
  return `${date.getHours()} h ${String(date.getMinutes()).padStart(2, "0")}`;
}

export type Problem =
  | { readonly kind: "invalid"; readonly message: string }
  | { readonly kind: "missing"; readonly title: string; readonly detail: string }
  | { readonly kind: "failure"; readonly title: string; readonly detail: string };

/** Ce qui s'affiche à la place du rapport : domaine inexistant, ou panne. */
export type Trouble = Exclude<Problem, { kind: "invalid" }>;

/** Réponse d'erreur de l'API (RFC 9457) vers l'état à afficher. */
export function readProblem(status: number, body: unknown): Problem {
  const { title, detail } = (body ?? {}) as { title?: string; detail?: string };
  if (status === 422) {
    const head = title ?? "Domaine invalide";
    return { kind: "invalid", message: detail ? `${head}. ${detail}` : `${head}.` };
  }
  if (status === 404) return { kind: "missing", title: title ?? "Domaine inexistant", detail: detail ?? "" };
  return {
    kind: "failure",
    title: title ?? "Analyse impossible",
    detail: detail ?? "Réessayez dans un instant.",
  };
}

/** Champ vide au moment de tester : même forme que le refus d'un domaine invalide. */
export const EMPTY_DOMAIN = "Saisissez un domaine. Exemple attendu : monentreprise.fr";

export const OFFLINE: Trouble = {
  kind: "failure",
  title: "Connexion impossible",
  detail: "Vérifiez votre connexion, puis réessayez.",
};
