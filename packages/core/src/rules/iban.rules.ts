import { WEIGHT, pass, type DetectionRule } from "./rule.ts";

const evidenceOf = (ctx: Parameters<DetectionRule["evaluate"]>[0]) =>
  ctx.requestedIban ? { field: ctx.requestedIban.field, quote: ctx.requestedIban.raw } : undefined;

export const ibanInvalid: DetectionRule = {
  id: "BCL-IBAN-001",
  category: "iban",
  name: "IBAN invalide",
  checks: "Format, longueur du pays et clé de contrôle ISO 13616 (modulo 97) de l'IBAN demandé.",
  rationale:
    "Un IBAN invalide trahit une modification manuelle du RIB, souvent maladroite, dans un document falsifié.",
  maxSeverity: "critical",
  stage: "local",
  evaluate(ctx) {
    const iban = ctx.requestedIban;
    if (!iban || iban.info.valid) return null;
    const evidence = evidenceOf(ctx);
    return {
      severity: "critical",
      title: "IBAN invalide",
      detail: iban.info.reason ?? "Cet IBAN ne peut pas exister.",
      weight: 0.7,
      ...(evidence ? { evidence } : {}),
    };
  },
};

export const ibanChanged: DetectionRule = {
  id: "BCL-IBAN-002",
  category: "iban",
  name: "Changement de RIB",
  checks: "Compare l'IBAN demandé à l'IBAN de référence du fournisseur.",
  rationale:
    "Le cœur de la fraude au faux fournisseur : faire payer une vraie facture sur le compte du fraudeur. Tout changement de RIB se vérifie par un appel au numéro habituel.",
  maxSeverity: "critical",
  stage: "local",
  evaluate(ctx) {
    const requested = ctx.requestedIban?.info;
    const reference = ctx.referenceIban;
    if (!requested?.valid || !reference?.valid) return null;
    if (requested.normalized === reference.normalized) {
      return pass("IBAN identique au référentiel", `Même compte que d'habitude (${requested.formatted}).`);
    }
    const evidence = evidenceOf(ctx);
    return {
      severity: "critical",
      title: "Le RIB a changé",
      detail: `L'IBAN demandé (${requested.formatted}) n'est pas celui que vous payez d'habitude (${reference.formatted}).`,
      weight: WEIGHT.critical,
      ...(evidence ? { evidence } : {}),
    };
  },
};

export const ibanForeignCountry: DetectionRule = {
  id: "BCL-IBAN-003",
  category: "iban",
  name: "Compte dans un autre pays",
  checks: "Compare le pays de l'IBAN demandé au pays du fournisseur (France par défaut).",
  rationale:
    "Les fonds détournés partent souvent vers des comptes ouverts à l'étranger, plus difficiles à rappeler.",
  maxSeverity: "high",
  stage: "local",
  evaluate(ctx) {
    const requested = ctx.requestedIban?.info;
    if (!requested?.valid) return null;
    const home = ctx.referenceIban?.valid ? ctx.referenceIban : null;
    const homeCountry = home?.country ?? "FR";
    if (requested.country === homeCountry) return null;
    const evidence = evidenceOf(ctx);
    return {
      severity: "high",
      title: `Compte en ${requested.countryName}`,
      detail: `Le fournisseur est en ${home?.countryName ?? "France"}, mais l'argent partirait vers un compte en ${requested.countryName}.`,
      weight: WEIGHT.high,
      ...(evidence ? { evidence } : {}),
    };
  },
};

export const ibanBankSwitch: DetectionRule = {
  id: "BCL-IBAN-004",
  category: "iban",
  name: "Changement de banque",
  checks: "Compare la banque de l'IBAN demandé à celle de l'IBAN de référence (codes banque français).",
  rationale:
    "Un changement de banque est rare chez un fournisseur établi ; c'est le prétexte le plus courant des fraudeurs.",
  maxSeverity: "medium",
  stage: "local",
  evaluate(ctx) {
    const requested = ctx.requestedIban?.info;
    const reference = ctx.referenceIban;
    if (!requested?.valid || !reference?.valid || requested.country !== reference.country) return null;
    if (!requested.bankCode || !reference.bankCode || requested.bankCode === reference.bankCode) return null;
    return {
      severity: "medium",
      title: "Nouvelle banque",
      detail: `Le fournisseur était chez ${reference.bankName ?? `la banque ${reference.bankCode}`}, le compte demandé est chez ${requested.bankName ?? `la banque ${requested.bankCode}`}.`,
      weight: 0.1,
    };
  },
};

export const IBAN_RULES = [ibanInvalid, ibanChanged, ibanForeignCountry, ibanBankSwitch] as const;
