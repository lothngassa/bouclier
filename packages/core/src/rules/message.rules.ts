import { findInText } from "../parsing/text.ts";
import type { DetectionRule, RuleContext } from "./rule.ts";

/**
 * Règles sur le texte du message.
 *
 * Elles s'exécutent toujours, avant la relecture par l'IA : le produit reste utile sans réseau
 * ni clé d'API, et un email piégé qui ferait taire l'IA n'efface aucun de ces signaux.
 * Chacune cite le passage exact qui l'a déclenchée.
 */

interface PatternRuleSpec {
  readonly id: `BCL-MSG-${string}`;
  readonly name: string;
  readonly checks: string;
  readonly rationale: string;
  readonly pattern: RegExp;
  readonly title: string;
  readonly detail: string;
  readonly weight: number;
}

function patternRule(spec: PatternRuleSpec): DetectionRule {
  return {
    id: spec.id,
    category: "message",
    name: spec.name,
    checks: spec.checks,
    rationale: spec.rationale,
    maxSeverity: "medium",
    stage: "message",
    evaluate(ctx: RuleContext) {
      for (const field of ["subject", "body"] as const) {
        // Recherche sur le texte cherchable : un invisible ou une apostrophe courbe ne suffit
        // plus à cacher un mot surveillé. La citation reste celle du message.
        const quote = findInText(ctx.request.email[field], spec.pattern);
        if (quote) {
          return {
            severity: "medium",
            title: spec.title,
            detail: spec.detail,
            weight: spec.weight,
            evidence: { field, quote },
          };
        }
      }
      return null;
    },
  };
}

/** Assemble plusieurs familles de formulations en un seul motif insensible à la casse. */
function oneOf(...forms: readonly RegExp[]): RegExp {
  return new RegExp(forms.map((f) => f.source).join("|"), "i");
}

export const messageBankChange = patternRule({
  id: "BCL-MSG-001",
  name: "Annonce d'un changement de coordonnées bancaires",
  checks: "Repère les formulations qui annoncent un nouveau RIB, IBAN ou une nouvelle banque.",
  rationale: "C'est l'objet même de la fraude au faux RIB : toujours confirmer par téléphone.",
  pattern: oneOf(
    /(changement|modification|mise à jour)s? (de |des )?(nos |vos )?(coordonn[ée]es bancaires|rib|iban)/,
    /nouve(au|l|lles?) (rib|iban|compte|coordonn[ée]es bancaires|r[ée]f[ée]rences bancaires|domiciliation|[ée]tablissement bancaire)/,
    /chang[ée]r? de banque|chang(ement|[ée]) d'[ée]tablissement( bancaire)?/,
    /(coordonn[ée]es|r[ée]f[ée]rences|informations|domiciliation) bancaires? (ont|a) (chang[ée]|[ée]volu[ée]|[ée]t[ée] (mises? à jour|modifi[ée]es?))/,
  ),
  title: "Annonce d'un nouveau RIB",
  detail:
    "Le message annonce un changement de coordonnées bancaires : c'est exactement le scénario du faux RIB.",
  weight: 0.25,
});

export const messageUrgency = patternRule({
  id: "BCL-MSG-002",
  name: "Pression sur le délai",
  checks: "Repère l'urgence artificielle : aujourd'hui, impérativement, sans délai, pénalités.",
  rationale: "L'urgence sert à empêcher la victime de prendre le temps de vérifier.",
  pattern: oneOf(
    /urgen(t|ce)\w*|imp[ée]rativement|d[èe]s aujourd'hui|aujourd'hui m[êe]me|sans d[ée]lai|imm[ée]diatement|p[ée]nalit[ée]s?/,
    /au plus vite|d[èe]s que possible|dans les (plus )?brefs d[ée]lais|avant ce soir|sous 24 ?h|\basap\b/,
  ),
  title: "Pression sur le délai",
  detail: "L'urgence est l'arme favorite des fraudeurs : elle empêche de vérifier.",
  weight: 0.15,
});

export const messageDiscouragesVerification = patternRule({
  id: "BCL-MSG-003",
  name: "Dissuasion de vérifier",
  checks: "Repère les demandes de ne pas appeler, de rester discret ou de ne répondre que par email.",
  rationale: "Un vrai fournisseur n'interdit jamais de l'appeler. Le fraudeur, si : un appel le démasque.",
  pattern: oneOf(
    /ne (pas|plus) (nous )?(appeler|t[ée]l[ée]phoner|contacter)|[ée]vite[rz] (de nous |d')appeler|inutile (de nous |d')appeler/,
    /uniquement (joignable )?par (e-?mail|mail|courriel)|joignable uniquement par (e-?mail|mail|courriel)/,
    /privil[ée]gi(er|ez) (l'|le )?(e-?mail|mail|courriel)/,
    /(standard|lignes?)( t[ée]l[ée]phoniques?)? (est |sont )?(momentan[ée]ment |actuellement |temporairement )?(indisponibles?|ferm[ée]e?s?|coup[ée]e?s?|en panne|injoignables?)/,
    /confidentiel\w*|en toute discr[ée]tion/,
  ),
  title: "On vous dissuade de vérifier",
  detail: "Un vrai fournisseur ne vous interdit jamais de l'appeler.",
  weight: 0.3,
});

export const messagePretext = patternRule({
  id: "BCL-MSG-004",
  name: "Prétexte exceptionnel",
  checks: "Repère les prétextes classiques : audit, contrôle fiscal, fusion, rachat, opération spéciale.",
  rationale: "Ces prétextes justifient une demande inhabituelle et impressionnent l'interlocuteur.",
  pattern: oneOf(
    /audit\w*|contr[ôo]le fiscal|op[ée]ration (confidentielle|sp[ée]ciale)|rachat|fusion/,
    /r[ée]organisation|restructuration|changement d'expert-comptable/,
    /(si[èe]ge|maison m[èe]re|groupe) (reprend|centralise|g[èe]re d[ée]sormais)/,
  ),
  title: "Prétexte exceptionnel",
  detail: "Audit, contrôle, fusion : des prétextes classiques pour justifier une demande inhabituelle.",
  weight: 0.1,
});

export const messageUnreadAttachment: DetectionRule = {
  id: "BCL-MSG-005",
  category: "message",
  name: "Pièce jointe non lue",
  checks:
    "Signale une facture jointe dont aucun IBAN n'a été lu : pas de relecture par l'IA, ou une relecture qui n'en a tiré aucun.",
  rationale:
    "Le RIB frauduleux peut ne figurer que sur la facture jointe : sans la lire, un message anodin ne prouve rien.",
  maxSeverity: "medium",
  stage: "message",
  onlyIfInvoiceUnread: true,
  evaluate(ctx) {
    if (!ctx.attachmentName) return null;
    return {
      severity: "medium",
      title: "Facture jointe non lue",
      detail: `Aucun IBAN n'a été lu sur ${ctx.attachmentName} : le RIB qu'elle porte n'a pas été vérifié.`,
      weight: 0.2,
    };
  },
};

export const MESSAGE_RULES = [
  messageBankChange,
  messageUrgency,
  messageDiscouragesVerification,
  messagePretext,
  messageUnreadAttachment,
] as const;
