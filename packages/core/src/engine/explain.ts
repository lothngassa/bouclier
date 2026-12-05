import type { Finding, Verdict } from "../model/types.ts";
import { searchable } from "../parsing/text.ts";

/**
 * Explications et consignes déterministes.
 *
 * Les consignes de sécurité ne sont jamais rédigées par l'IA : elles viennent de ce
 * "playbook" relu, pour qu'un message piégé ne puisse pas les détourner (ADR-0003).
 */

/**
 * Formulations rassurantes qu'un résumé ne doit jamais porter quand le verdict alerte. Un
 * email piégé peut pousser l'IA à écrire « ce paiement est sûr » : le verdict reste celui des
 * règles, et un résumé qui le contredit est remplacé par le résumé déterministe.
 */
const REASSURING = new RegExp(
  [
    /vous pouvez (le |la |les )?(payer|régler|valider|traiter)/,
    /pay(ez|er) (sans|en toute)/,
    /(sans|aucun) risque/,
    /en toute (sécurité|confiance)/,
    /(paiement|demande|email|e-mail|message|facture|virement) (est |semble |paraît )?(sûre?|légitime|authentique|fiable|sans danger)/,
    /rien d'(anormal|inquiétant|suspect)/,
    /aucun (signal|indice|élément) (de fraude|suspect|inquiétant)/,
  ]
    .map((r) => r.source)
    .join("|"),
  "i",
);

/** Vrai si un résumé rassure alors que le verdict demande d'arrêter ou de vérifier. */
export function summaryContradicts(verdict: Verdict, summary: string): boolean {
  return verdict !== "clear" && REASSURING.test(searchable(summary).text);
}

export const HEADLINES: Record<Verdict, string> = {
  stop: "Stop. Ne payez pas.",
  verify: "Vérifiez avant de payer.",
  clear: "Aucun signal majeur détecté.",
};

/**
 * Mention qui accompagne toujours le verdict favorable : Bouclier ne voit que ce qu'on lui
 * montre, un résultat favorable n'est donc jamais une garantie. Texte fixe, jamais écrit par l'IA.
 */
export const NO_GUARANTEE = "Ce résultat ne garantit pas l'absence de fraude.";

const has = (findings: readonly Finding[], ruleId: string) =>
  findings.some((f) => f.ruleId === ruleId && f.severity !== "pass");

export function playbook(verdict: Verdict, findings: readonly Finding[]): string[] {
  if (verdict === "clear") {
    return [
      `${NO_GUARANTEE} Bouclier n'a relevé aucun signal majeur, mais il ne voit que ce message.`,
      "Vous pouvez traiter ce paiement selon votre procédure habituelle.",
      "Gardez le réflexe : un changement de RIB se confirme toujours par téléphone.",
    ];
  }

  const actions: string[] = [];
  actions.push(
    verdict === "stop"
      ? "Ne faites aucun virement tant que la demande n'est pas confirmée."
      : "Suspendez le paiement le temps d'une vérification.",
  );
  actions.push(
    "Appelez le fournisseur au numéro de votre fichier ou d'une ancienne facture, jamais celui de cet email.",
  );
  if (["BCL-SND-001", "BCL-SND-003", "BCL-SND-004", "BCL-SND-007"].some((id) => has(findings, id))) {
    actions.push("Ne répondez pas à cet email : votre réponse arriverait chez le fraudeur.");
  }
  if (has(findings, "BCL-IBAN-002") || has(findings, "BCL-IBAN-003")) {
    actions.push("Ne modifiez pas le RIB dans votre logiciel avant cette confirmation orale.");
  }
  if (has(findings, "BCL-MSG-005")) {
    actions.push("Comparez vous-même le RIB de la facture jointe à celui de votre fichier fournisseur.");
  }
  if (verdict === "stop") {
    actions.push("Prévenez votre responsable et conservez l'email : il servira de preuve.");
  }
  return actions;
}

/**
 * Titre d'un constat inséré au milieu d'une phrase : seule sa première lettre baisse, pour
 * garder les sigles et les noms propres (« le RIB a changé », « compte en Lituanie »). Un
 * titre qui s'ouvre sur un sigle reste tel quel (« IBAN invalide »).
 */
export function inSentence(title: string): string {
  if (/^\p{Lu}{2,}(?!\p{Ll})/u.test(title)) return title;
  return title.charAt(0).toLowerCase() + title.slice(1);
}

export function fallbackSummary(verdict: Verdict, findings: readonly Finding[]): string {
  const alerts = findings
    .filter((f) => f.severity !== "pass" && f.severity !== "low")
    .toSorted((a, b) => b.weight - a.weight);
  if (verdict === "clear" || alerts.length === 0) {
    return "Aucune règle n'a relevé de signal majeur sur l'expéditeur, son domaine, le compte bancaire ni le texte du message.";
  }
  const top = alerts
    .slice(0, 3)
    .map((f) => inSentence(f.title))
    .join(", ");
  const count = alerts.length;
  return `${count} ${count > 1 ? "signaux" : "signal"} d'alerte, dont : ${top}. ${
    verdict === "stop"
      ? "Ce sont les marques d'une tentative de fraude au faux RIB."
      : "Une confirmation par téléphone s'impose avant de payer."
  }`;
}
