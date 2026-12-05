import { WEIGHT, pass, type DetectionRule, type RuleContext } from "./rule.ts";

const DAY_MS = 86_400_000;

export function domainAgeDays(ctx: RuleContext): number | null {
  if (!ctx.domain?.registeredAt) return null;
  return Math.floor((ctx.now.getTime() - new Date(ctx.domain.registeredAt).getTime()) / DAY_MS);
}

export function humanAge(days: number): string {
  if (days < 1) return "aujourd'hui";
  if (days < 60) return `il y a ${days} jour${days > 1 ? "s" : ""}`;
  if (days < 730) return `il y a ${Math.round(days / 30)} mois`;
  return `il y a ${Math.floor(days / 365)} ans`;
}

const sim = (ctx: RuleContext) => (ctx.domainSimulated ? { simulated: true } : {});

export const domainNonexistent: DetectionRule = {
  id: "BCL-DOM-001",
  category: "domain",
  name: "Domaine inexistant",
  checks: "Vérifie dans le DNS public que le domaine de l'expéditeur existe.",
  rationale:
    "Un domaine qui n'existe pas ne peut pas envoyer d'email légitime : l'adresse affichée est forgée.",
  maxSeverity: "critical",
  stage: "domain",
  evaluate(ctx) {
    if (!ctx.domain || ctx.domain.exists) return null;
    return {
      severity: "critical",
      title: "Ce domaine n'existe pas",
      detail: `${ctx.domain.domain} n'est enregistré nulle part : l'adresse de l'expéditeur est forcément falsifiée.`,
      weight: WEIGHT.critical,
      ...sim(ctx),
    };
  },
};

export const domainYoung: DetectionRule = {
  id: "BCL-DOM-002",
  category: "domain",
  name: "Domaine récent",
  checks: "Lit la date de création du domaine dans le registre public (RDAP).",
  rationale:
    "Les domaines sosies sont achetés quelques jours avant l'attaque. Un vrai fournisseur a un domaine ancien.",
  maxSeverity: "critical",
  stage: "domain",
  evaluate(ctx) {
    const days = domainAgeDays(ctx);
    if (days === null || !ctx.domain?.exists) return null;
    if (days < 30) {
      return {
        severity: "critical",
        title: `Domaine créé ${humanAge(days)}`,
        detail: "Les fraudeurs achètent un domaine sosie quelques jours avant de frapper.",
        weight: 0.55,
        ...sim(ctx),
      };
    }
    if (days < 180) {
      return {
        severity: "medium",
        title: `Domaine récent, créé ${humanAge(days)}`,
        detail: "Un fournisseur installé a généralement un domaine bien plus ancien.",
        weight: WEIGHT.medium,
        ...sim(ctx),
      };
    }
    return pass(
      `Domaine créé ${humanAge(days)}`,
      "L'ancienneté est rassurante, mais ne protège pas d'une boîte mail piratée.",
      sim(ctx),
    );
  },
};

export const domainUnprotected: DetectionRule = {
  id: "BCL-DOM-003",
  category: "domain",
  name: "Domaine sans protection",
  checks: "Cherche les enregistrements SPF et DMARC du domaine de l'expéditeur.",
  rationale:
    "Sans SPF ni DMARC, n'importe qui peut envoyer des emails au nom de ce domaine : l'adresse affichée ne prouve rien.",
  maxSeverity: "medium",
  stage: "domain",
  evaluate(ctx) {
    const facts = ctx.domain;
    if (!facts?.exists) return null;
    if (!facts.spf.present && !facts.dmarc.present) {
      return {
        severity: "medium",
        title: "Aucune protection anti-usurpation",
        detail: "Ni SPF ni DMARC : n'importe qui peut écrire au nom de ce domaine.",
        weight: 0.12,
        ...sim(ctx),
      };
    }
    if (facts.dmarc.policy === "reject" || facts.dmarc.policy === "quarantine") {
      return pass(
        "Domaine protégé contre l'usurpation",
        `DMARC en mode « ${facts.dmarc.policy} » : les faux emails à ce nom sont bloqués.`,
        sim(ctx),
      );
    }
    return null;
  },
};

export const DOMAIN_RULES = [domainNonexistent, domainYoung, domainUnprotected] as const;
