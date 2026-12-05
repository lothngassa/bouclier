import { DOMAIN_RULES } from "./domain.rules.ts";
import { IBAN_RULES } from "./iban.rules.ts";
import { MESSAGE_RULES } from "./message.rules.ts";
import type { DetectionRule } from "./rule.ts";
import { SENDER_RULES } from "./sender.rules.ts";

/** Registre unique des règles : l'ordre est celui de l'affichage dans le catalogue. */
export const RULES: readonly DetectionRule[] = [
  ...IBAN_RULES,
  ...SENDER_RULES,
  ...DOMAIN_RULES,
  ...MESSAGE_RULES,
];

const ids = RULES.map((r) => r.id);
if (new Set(ids).size !== ids.length) {
  throw new Error("Identifiants de règles en double dans le registre.");
}

export function rulesForStage(stage: DetectionRule["stage"]): readonly DetectionRule[] {
  return RULES.filter((r) => r.stage === stage);
}

/** Métadonnées publiques des règles, sans leur code : pour le catalogue et l'API. */
export function ruleCatalog() {
  return RULES.map(({ id, category, name, checks, rationale, maxSeverity, stage }) => ({
    id,
    category,
    name,
    checks,
    rationale,
    maxSeverity,
    stage,
  }));
}
