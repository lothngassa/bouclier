import type {
  AnalysisReport,
  Attachment,
  DomainFacts,
  Evidence,
  Finding,
  MessageReview,
  PaymentRequest,
} from "../model/types.ts";
import { isFreeMailProvider, parseEmailAddress, toDomain } from "../parsing/domain-name.ts";
import { analyzeIban, findIbans } from "../parsing/iban.ts";
import { parseAuthenticationResults } from "../parsing/raw-email.ts";
import type { EngineDependencies } from "../ports/index.ts";
import { RULES } from "../rules/registry.ts";
import type { DetectionRule, RuleContext } from "../rules/rule.ts";
import { HEADLINES, fallbackSummary, playbook, summaryContradicts } from "./explain.ts";
import { AI_WEIGHTS, riskScore, verdictFor } from "./scoring.ts";

export const ENGINE_VERSION = "1.2.1";

/**
 * Pipeline d'analyse : lecture, compte bancaire, expéditeur, domaine, message, verdict.
 *
 * Chaque étape émet des événements : l'interface affiche ainsi la progression réelle de
 * l'enquête (et non une animation simulée). Le pipeline ne lève jamais à cause d'un service
 * externe : un DNS muet ou une IA indisponible dégradent l'analyse, sans l'interrompre.
 */

export type StageId = "parse" | "iban" | "sender" | "domain" | "message" | "verdict";

export type PipelineEvent =
  | {
      readonly type: "stage";
      readonly stage: StageId;
      readonly status: "running" | "done" | "skipped";
      readonly note?: string;
    }
  | { readonly type: "finding"; readonly finding: Finding }
  | { readonly type: "report"; readonly report: AnalysisReport };

export interface AnalyzeOptions {
  readonly attachment?: Attachment;
  readonly onEvent?: (event: PipelineEvent) => void;
}

function toFinding(rule: DetectionRule, ctx: RuleContext): Finding | null {
  const hit = rule.evaluate(ctx);
  if (!hit) return null;
  return { ruleId: rule.id, category: rule.category, source: "rule", ...hit };
}

function selectRequestedIban(
  request: PaymentRequest,
  reference: string | null,
): RuleContext["requestedIban"] {
  if (request.iban?.trim()) {
    return { info: analyzeIban(request.iban), raw: request.iban.trim(), field: "iban" };
  }
  const matches = findIbans(`${request.email.subject}\n${request.email.body}`);
  const chosen = matches.find((m) => m.normalized !== reference) ?? matches[0];
  return chosen ? { info: analyzeIban(chosen.normalized), raw: chosen.raw, field: "body" } : null;
}

/** Garde la citation de l'IA seulement si elle figure mot pour mot dans le message. */
function locateQuote(request: PaymentRequest, quote: string | null): Evidence | undefined {
  const q = quote?.trim();
  if (!q || q.length < 3) return undefined;
  for (const field of ["subject", "body", "from", "replyTo"] as const) {
    if (request.email[field]?.includes(q)) return { field, quote: q };
  }
  return undefined;
}

function aiFindings(review: MessageReview, request: PaymentRequest): Finding[] {
  return review.signals.map((signal, i) => {
    const evidence = locateQuote(request, signal.quote);
    return {
      ruleId: `BCL-AI-${String(i + 1).padStart(3, "0")}`,
      category: "message",
      source: "ai",
      severity: signal.severity,
      title: signal.title,
      detail: signal.detail,
      weight: AI_WEIGHTS[signal.severity],
      ...(evidence ? { evidence } : {}),
    };
  });
}

export async function analyzePayment(
  request: PaymentRequest,
  deps: EngineDependencies,
  options: AnalyzeOptions = {},
): Promise<AnalysisReport> {
  const started = Date.now();
  const emit = options.onEvent ?? (() => undefined);
  const findings: Finding[] = [];
  let rulesEvaluated = 0;

  const run = (rules: readonly DetectionRule[], ctx: RuleContext) => {
    for (const rule of rules) {
      rulesEvaluated++;
      const finding = toFinding(rule, ctx);
      if (finding) {
        findings.push(finding);
        emit({ type: "finding", finding });
      }
    }
  };
  const byStage = (stage: DetectionRule["stage"], category?: DetectionRule["category"]) =>
    RULES.filter((r) => r.stage === stage && (!category || r.category === category));

  // 1. Lecture
  emit({ type: "stage", stage: "parse", status: "running" });
  const supplierDomain = request.supplier.domain ? toDomain(request.supplier.domain) : null;
  const referenceIban = request.supplier.iban?.trim() ? analyzeIban(request.supplier.iban) : null;
  const sender = parseEmailAddress(request.email.from);
  let ctx: RuleContext = {
    request,
    sender,
    replyTo: parseEmailAddress(request.email.replyTo),
    returnPath: parseEmailAddress(request.email.returnPath),
    supplierDomain,
    referenceIban,
    requestedIban: selectRequestedIban(request, referenceIban?.normalized ?? null),
    authentication: parseAuthenticationResults(request.email.authenticationResults),
    domain: null,
    domainSimulated: false,
    attachmentName: options.attachment?.name ?? null,
    now: deps.clock?.now() ?? new Date(),
  };
  emit({ type: "stage", stage: "parse", status: "done" });

  // 2. Compte bancaire
  emit({ type: "stage", stage: "iban", status: "running" });
  run(byStage("local", "iban"), ctx);
  emit({
    type: "stage",
    stage: "iban",
    status: ctx.requestedIban ? "done" : "skipped",
    ...(ctx.requestedIban ? {} : { note: "aucun IBAN dans le message" }),
  });

  // 3. Expéditeur
  emit({ type: "stage", stage: "sender", status: "running" });
  run(byStage("local", "sender"), ctx);
  emit({ type: "stage", stage: "sender", status: sender ? "done" : "skipped" });

  // 4. Domaine : DNS public et registre, en parallèle
  if (sender && !isFreeMailProvider(sender.domain)) {
    emit({ type: "stage", stage: "domain", status: "running" });
    const [dns, registeredAt] = await Promise.all([
      deps.dns.inspect(sender.domain).catch(() => null),
      deps.registry.registeredAt(sender.domain).catch(() => null),
    ]);
    if (dns) {
      const simulated = deps.isSimulated?.(sender.domain) ?? false;
      const domain: DomainFacts = {
        ...dns,
        domain: sender.domain,
        registeredAt,
        source: simulated ? "fixture" : "live",
      };
      ctx = { ...ctx, domain, domainSimulated: simulated };
      run(byStage("domain"), ctx);
      emit({ type: "stage", stage: "domain", status: "done" });
    } else {
      emit({ type: "stage", stage: "domain", status: "skipped", note: "DNS injoignable" });
    }
  } else {
    emit({ type: "stage", stage: "domain", status: "skipped" });
  }

  // 5. Message : les règles du texte tournent toujours, puis l'IA relit. Elle reçoit leurs
  // constats comme déjà établis et ne peut qu'en ajouter : un email piégé qui fait taire l'IA
  // n'efface aucun signal déterministe.
  emit({ type: "stage", stage: "message", status: "running" });
  const messageRules = byStage("message");
  run(
    messageRules.filter((r) => !r.onlyIfInvoiceUnread),
    ctx,
  );
  let review: MessageReview | null = null;
  let reviewerNote: string | undefined;
  if (deps.reviewer) {
    try {
      review = await deps.reviewer.review({
        request,
        findings: [...findings],
        ...(options.attachment ? { attachment: options.attachment } : {}),
      });
    } catch (error) {
      reviewerNote = error instanceof Error ? error.message : "Revue IA indisponible.";
    }
  } else {
    reviewerNote = "Revue IA non configurée.";
  }

  if (review) {
    for (const finding of aiFindings(review, request)) {
      findings.push(finding);
      emit({ type: "finding", finding });
    }
    // L'IBAN peut ne figurer que sur la facture jointe, lue par l'IA.
    if (!ctx.requestedIban && review.extracted.iban) {
      ctx = {
        ...ctx,
        requestedIban: {
          info: analyzeIban(review.extracted.iban),
          raw: review.extracted.iban,
          field: "iban",
        },
      };
      run(byStage("local", "iban"), ctx);
    }
  }
  // La facture ne compte comme lue que si l'IA en a tiré un IBAN : une relecture muette, obtenue
  // par exemple par une injection cachée dans la facture, ne fait pas taire l'alerte.
  if (!review?.extracted.iban) {
    run(
      messageRules.filter((r) => r.onlyIfInvoiceUnread),
      ctx,
    );
  }
  emit({ type: "stage", stage: "message", status: "done", ...(reviewerNote ? { note: reviewerNote } : {}) });

  // 6. Verdict
  emit({ type: "stage", stage: "verdict", status: "running" });
  const score = riskScore(findings);
  const verdict = verdictFor(score);
  // Un résumé vide de l'IA, ou qui contredit le verdict, bascule sur le résumé déterministe.
  const aiSummary = review?.summary.trim();
  const rejected = aiSummary ? summaryContradicts(verdict, aiSummary) : false;
  if (rejected) reviewerNote = "Résumé de l'IA écarté : il contredisait le verdict des règles.";
  const report: AnalysisReport = {
    score,
    verdict,
    headline: HEADLINES[verdict],
    summary: aiSummary?.length && !rejected ? aiSummary : fallbackSummary(verdict, findings),
    actions: playbook(verdict, findings),
    findings,
    iban: ctx.requestedIban?.info ?? null,
    sender,
    domain: ctx.domain,
    meta: {
      engineVersion: ENGINE_VERSION,
      rulesEvaluated,
      durationMs: Date.now() - started,
      reviewer: review ? "ai" : "heuristics",
      ...(reviewerNote ? { reviewerNote } : {}),
    },
  };
  emit({ type: "stage", stage: "verdict", status: "done" });
  emit({ type: "report", report });
  return report;
}
