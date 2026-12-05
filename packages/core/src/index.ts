/**
 * @bouclier/core : API publique du moteur de détection.
 * Tout ce qui n'est pas exporté ici est un détail d'implémentation.
 */
export type * from "./model/types.ts";
export type * from "./ports/index.ts";

export {
  analyzePayment,
  ENGINE_VERSION,
  type AnalyzeOptions,
  type PipelineEvent,
  type StageId,
} from "./engine/pipeline.ts";
export { riskScore, verdictFor, noisyOr, THRESHOLDS, AI_RISK_CAP } from "./engine/scoring.ts";
export { HEADLINES, NO_GUARANTEE, playbook } from "./engine/explain.ts";

export { RULES, ruleCatalog } from "./rules/registry.ts";
export type { DetectionRule, RuleContext, RuleHit } from "./rules/rule.ts";

export { analyzeIban, findIbans, formatIban, normalizeIban } from "./parsing/iban.ts";
export { parseEmailAddress, toDomain, isValidDomain, isFreeMailProvider } from "./parsing/domain-name.ts";
export {
  parseRawEmail,
  looksLikeRawEmail,
  parseAuthenticationResults,
  type AuthenticationResults,
} from "./parsing/raw-email.ts";
export { compareDomains, type DomainComparison } from "./similarity/lookalike.ts";

export {
  gradeDomain,
  type DomainGrade,
  type Grade,
  type DnsFix,
  type GradeFinding,
} from "./domain-grade/grade.ts";
