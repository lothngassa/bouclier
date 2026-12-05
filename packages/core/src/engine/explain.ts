import type { Finding, Verdict } from "../model/types.ts";

/**
 * Explications et consignes déterministes.
 *
 * Les consignes de sécurité ne sont jamais rédigées par l'IA : elles viennent de ce
 * "playbook" relu, pour qu'un message piégé ne puisse pas les détourner (ADR-0003).
 */

export const HEADLINES: Record<Verdict, string> = {
  stop: "Stop. Ne payez pas.",
  verify: "Vérifiez avant de payer.",
  clear: "Rien d'anormal détecté.",
};

const has = (findings: readonly Finding[], ruleId: string) =>
  findings.some((f) => f.ruleId === ruleId && f.severity !== "pass");

export function playbook(verdict: Verdict, findings: readonly Finding[]): string[] {
  if (verdict === "clear") {
    return [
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

export function fallbackSummary(verdict: Verdict, findings: readonly Finding[]): string {
  const alerts = findings
    .filter((f) => f.severity !== "pass" && f.severity !== "low")
    .toSorted((a, b) => b.weight - a.weight);
  if (verdict === "clear" || alerts.length === 0) {
    return "L'expéditeur, son domaine et le compte bancaire correspondent à ce que vous connaissez de ce fournisseur.";
  }
  const top = alerts
    .slice(0, 3)
    .map((f) => f.title.toLowerCase())
    .join(", ");
  const count = alerts.length;
  return `${count} signal${count > 1 ? "aux" : ""} d'alerte, dont : ${top}. ${
    verdict === "stop"
      ? "Ce sont les marques d'une tentative de fraude au faux RIB."
      : "Une confirmation par téléphone s'impose avant de payer."
  }`;
}
