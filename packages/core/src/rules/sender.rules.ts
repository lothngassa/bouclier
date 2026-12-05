import { displayedAddresses, isFreeMailProvider } from "../parsing/domain-name.ts";
import { compareDomains } from "../similarity/lookalike.ts";
import type { EmailAddress } from "../model/types.ts";
import { WEIGHT, pass, type DetectionRule } from "./rule.ts";

/** Le domaine tel que l'utilisateur le voit : c'est lui qu'on compare au fournisseur. */
const shownDomain = (address: EmailAddress) => address.unicodeDomain ?? address.domain;

export const senderLookalike: DetectionRule = {
  id: "BCL-SND-001",
  category: "sender",
  name: "Domaine sosie",
  checks:
    "Compare au domaine du fournisseur celui de l'expéditeur, puis celui de l'adresse « Répondre à » : extension changée, lettres confondables, faute de frappe, mot ajouté, sous-domaine.",
  rationale:
    "Le fraudeur achète un domaine presque identique pour que l'adresse paraisse légitime au premier coup d'œil, ou pour y détourner les réponses d'une vraie boîte piratée.",
  maxSeverity: "critical",
  stage: "local",
  evaluate(ctx) {
    const supplier = ctx.supplierDomain;
    if (!ctx.sender || !supplier) return null;
    const shown = shownDomain(ctx.sender);
    const cmp = compareDomains(shown, supplier);
    if (cmp.kind === "lookalike") {
      return {
        severity: "critical",
        title: "Adresse sosie du fournisseur",
        detail: `${shown} imite ${supplier} : ${cmp.explanation}.`,
        weight: 0.65,
        evidence: { field: "from", quote: shown },
      };
    }
    const reply = ctx.replyTo ? shownDomain(ctx.replyTo) : null;
    const replyCmp = reply ? compareDomains(reply, supplier) : null;
    if (reply && replyCmp?.kind === "lookalike") {
      return {
        severity: "critical",
        title: "Réponses envoyées vers un sosie",
        detail: `Le message part de ${shown}, mais vos réponses iraient à ${reply}, qui imite ${supplier} : ${replyCmp.explanation}.`,
        weight: 0.65,
        evidence: { field: "replyTo", quote: reply },
      };
    }
    if (cmp.kind === "same") {
      return pass("Domaine habituel du fournisseur", `${shown} est bien le domaine du fournisseur.`);
    }
    return null;
  },
};

export const senderUnknownDomain: DetectionRule = {
  id: "BCL-SND-002",
  category: "sender",
  name: "Domaine inconnu pour ce fournisseur",
  checks: "Signale un domaine d'expéditeur sans rapport avec le domaine connu du fournisseur.",
  rationale:
    "Une facture d'un fournisseur connu qui arrive d'un domaine étranger à son entreprise est anormale.",
  maxSeverity: "high",
  stage: "local",
  evaluate(ctx) {
    if (!ctx.sender || !ctx.supplierDomain || isFreeMailProvider(ctx.sender.domain)) return null;
    const shown = shownDomain(ctx.sender);
    if (compareDomains(shown, ctx.supplierDomain).kind !== "unrelated") return null;
    return {
      severity: "high",
      title: "Domaine inconnu pour ce fournisseur",
      detail: `Ce fournisseur écrit normalement depuis ${ctx.supplierDomain}, pas depuis ${shown}.`,
      weight: 0.3,
      evidence: { field: "from", quote: shown },
    };
  },
};

export const senderFreeMail: DetectionRule = {
  id: "BCL-SND-003",
  category: "sender",
  name: "Messagerie gratuite",
  checks: "Détecte un expéditeur ou une adresse de réponse sur une messagerie grand public.",
  rationale: "Une entreprise n'envoie pas ses factures depuis une boîte gratuite créée en deux minutes.",
  maxSeverity: "high",
  stage: "local",
  evaluate(ctx) {
    const target = [ctx.sender, ctx.replyTo].find((a) => a && isFreeMailProvider(a.domain));
    if (!target) return null;
    const field = target === ctx.sender ? "from" : "replyTo";
    return {
      severity: "high",
      title: "Messagerie gratuite",
      detail: `${target.address} est une adresse grand public : aucune entreprise ne facture depuis ${target.domain}.`,
      weight: WEIGHT.high,
      evidence: { field, quote: target.address },
    };
  },
};

export const senderReplyToDivergence: DetectionRule = {
  id: "BCL-SND-004",
  category: "sender",
  name: "Réponse détournée",
  checks: "Compare le domaine de l'adresse « Répondre à » à celui de l'expéditeur affiché.",
  rationale:
    "Le fraudeur affiche l'adresse du vrai fournisseur, mais fait arriver vos réponses dans sa propre boîte.",
  maxSeverity: "high",
  stage: "local",
  evaluate(ctx) {
    if (!ctx.sender || !ctx.replyTo || ctx.replyTo.domain === ctx.sender.domain) return null;
    return {
      severity: "high",
      title: "Vos réponses partent ailleurs",
      detail: `Si vous répondez, votre message ira à ${ctx.replyTo.address}, pas à ${ctx.sender.address}.`,
      weight: 0.4,
      evidence: { field: "replyTo", quote: ctx.replyTo.address },
    };
  },
};

export const senderAuthentication: DetectionRule = {
  id: "BCL-SND-005",
  category: "sender",
  name: "Authentification de l'email",
  checks: "Lit l'en-tête Authentication-Results (SPF, DKIM, DMARC) quand l'email original est fourni.",
  rationale:
    "Un échec DMARC ou SPF prouve que le message n'a pas été envoyé par les serveurs du domaine affiché : c'est une usurpation.",
  maxSeverity: "critical",
  stage: "local",
  evaluate(ctx) {
    const auth = ctx.authentication;
    if (!auth) return null;
    if (auth.dmarc === "fail" || (auth.spf === "fail" && auth.dkim !== "pass")) {
      return {
        severity: "critical",
        title: "Email usurpé",
        detail: `Les serveurs de réception ont rejeté l'authentification du message (DMARC ${auth.dmarc ?? "absent"}, SPF ${auth.spf ?? "absent"}, DKIM ${auth.dkim ?? "absent"}).`,
        weight: 0.6,
      };
    }
    if (auth.dmarc === "pass") {
      return pass(
        "Email authentifié",
        "Le message vient bien des serveurs du domaine affiché (DMARC validé). Attention : une boîte piratée passe aussi ce contrôle.",
      );
    }
    return null;
  },
};

export const senderReturnPath: DetectionRule = {
  id: "BCL-SND-006",
  category: "sender",
  name: "Chemin de retour divergent",
  checks: "Compare le domaine du Return-Path (enveloppe technique) au domaine affiché.",
  rationale:
    "Un chemin de retour sur un autre domaine révèle souvent un envoi depuis une infrastructure tierce.",
  maxSeverity: "medium",
  stage: "local",
  evaluate(ctx) {
    if (!ctx.sender || !ctx.returnPath) return null;
    const cmp = compareDomains(ctx.returnPath.domain, ctx.sender.domain);
    if (cmp.kind === "same") return null;
    return {
      severity: "medium",
      title: "Envoyé par un autre serveur",
      detail: `L'enveloppe technique du message vient de ${ctx.returnPath.domain}, pas de ${ctx.sender.domain}.`,
      weight: WEIGHT.medium,
      evidence: { field: "returnPath", quote: ctx.returnPath.address },
    };
  },
};

export const senderDisplayNameSpoof: DetectionRule = {
  id: "BCL-SND-007",
  category: "sender",
  name: "Adresse trompeuse dans le nom affiché",
  checks:
    "Repère une adresse email écrite dans le nom affiché et la compare à l'adresse réelle de l'expéditeur.",
  rationale:
    "Beaucoup de messageries n'affichent que le nom : le fraudeur y écrit l'adresse du vrai fournisseur pour masquer la sienne.",
  maxSeverity: "critical",
  stage: "local",
  evaluate(ctx) {
    const sender = ctx.sender;
    if (!sender) return null;
    const shown = displayedAddresses(ctx.request.email.from).find((a) => a.domain !== sender.domain);
    if (!shown) return null;
    const impersonates =
      ctx.supplierDomain !== null && compareDomains(shown.domain, ctx.supplierDomain).kind === "same";
    return {
      severity: impersonates ? "critical" : "high",
      title: "Fausse adresse dans le nom affiché",
      detail: `Le nom affiché montre ${shown.address}, mais le message vient en réalité de ${sender.address}.`,
      weight: impersonates ? WEIGHT.critical : WEIGHT.high,
      evidence: { field: "from", quote: shown.address },
    };
  },
};

export const SENDER_RULES = [
  senderLookalike,
  senderUnknownDomain,
  senderFreeMail,
  senderReplyToDivergence,
  senderAuthentication,
  senderReturnPath,
  senderDisplayNameSpoof,
] as const;
