import "server-only";
import { analyzeIban, findIbans, normalizeIban, type IbanInfo } from "./iban";
import { compareDomains, cleanDomain, extractEmail, FREE_PROVIDERS } from "./domain";
import { inspectDomain, type DomainFacts } from "./dns";
import { SIMULATED_DOMAINS, type AnalyzeInput } from "./scenarios";
import { aiReview, type AiReview, type Attachment } from "./ai";

export type Severity = "critical" | "high" | "medium" | "low" | "ok";
export type Category = "iban" | "expediteur" | "domaine" | "message";

export type Signal = {
  category: Category;
  severity: Severity;
  title: string;
  detail: string;
  points: number;
  source: "verification" | "ia";
  simulated?: boolean;
};

export type Verdict = "stop" | "vigilance" | "ok";

export type AnalysisResult = {
  score: number;
  verdict: Verdict;
  headline: string;
  summary: string;
  actions: string[];
  signals: Signal[];
  iban: IbanInfo | null;
  sender: { address: string; domain: string } | null;
  domainFacts: DomainFacts | null;
  ai: { used: boolean; note?: string };
  durationMs: number;
};

const AI_POINTS: Record<Exclude<Severity, "ok">, number> = { critical: 20, high: 12, medium: 6, low: 2 };
const AI_CAP = 35;

// Repli si l'IA n'est pas disponible : les grands classiques de l'ingénierie sociale.
const MESSAGE_PATTERNS: { re: RegExp; title: string; detail: string }[] = [
  {
    re: /(changement|modification|mise à jour|nouvel(le)?s?)\s+(de\s+)?(coordonn[ée]es\s+bancaires|rib|iban|compte|banque)|chang[ée] de banque/i,
    title: "Demande de changement de coordonnées bancaires",
    detail: "C'est le cœur de la fraude au faux RIB : toujours vérifier par téléphone.",
  },
  {
    re: /urgen|imp[ée]rativement|aujourd'hui|sans d[ée]lai|imm[ée]diat|p[ée]nalit/i,
    title: "Pression sur le délai",
    detail: "L'urgence sert à vous empêcher de prendre le temps de vérifier.",
  },
  {
    re: /confidenti|ne (pas|plus) (appeler|t[ée]l[ée]phoner|contacter)|uniquement par (e-?mail|mail|courriel)|discr[ée]tion/i,
    title: "On vous demande de ne pas vérifier",
    detail: "Un vrai fournisseur ne vous interdit jamais de l'appeler.",
  },
  {
    re: /audit|contr[ôo]le fiscal|op[ée]ration (confidentielle|sp[ée]ciale)|rachat|fusion/i,
    title: "Prétexte exceptionnel",
    detail: "Audit, contrôle, fusion : des prétextes classiques pour justifier une demande inhabituelle.",
  },
];

function domainFactsFor(domain: string): Promise<DomainFacts> {
  const simulated = SIMULATED_DOMAINS[domain];
  return simulated ? Promise.resolve(simulated) : inspectDomain(domain);
}

function formatAge(days: number): string {
  if (days < 1) return "aujourd'hui";
  if (days < 60) return `il y a ${days} jour${days > 1 ? "s" : ""}`;
  if (days < 730) return `il y a ${Math.round(days / 30)} mois`;
  return `il y a ${Math.floor(days / 365)} ans`;
}

export async function analyze(input: AnalyzeInput, attachment?: Attachment): Promise<AnalysisResult> {
  const started = Date.now();
  const signals: Signal[] = [];
  const push = (s: Omit<Signal, "source"> & { source?: Signal["source"] }) =>
    signals.push({ source: "verification", ...s });

  const knownDomain = input.supplierDomain ? cleanDomain(input.supplierDomain) : null;
  const knownIban = input.supplierIban ? analyzeIban(input.supplierIban) : null;
  const sender = extractEmail(input.from);
  const replyTo = input.replyTo ? extractEmail(input.replyTo) : null;

  // ---------- Expéditeur ----------
  if (!sender) {
    push({
      category: "expediteur",
      severity: "medium",
      title: "Adresse d'expéditeur illisible",
      detail: "Impossible de vérifier d'où vient ce message.",
      points: 10,
    });
  } else {
    if (FREE_PROVIDERS.has(sender.domain)) {
      push({
        category: "expediteur",
        severity: "high",
        title: "Messagerie gratuite",
        detail: `Envoyé depuis ${sender.domain} : une entreprise n'envoie pas ses factures depuis une boîte gratuite.`,
        points: 20,
      });
    }
    if (knownDomain) {
      const cmp = compareDomains(sender.domain, knownDomain);
      if (cmp.kind === "same") {
        push({
          category: "expediteur",
          severity: "ok",
          title: "Domaine habituel du fournisseur",
          detail: `${sender.domain} correspond au domaine enregistré.`,
          points: 0,
        });
      } else if (cmp.kind === "lookalike") {
        push({
          category: "expediteur",
          severity: "critical",
          title: "Domaine sosie du vrai fournisseur",
          detail: `${sender.domain} imite ${knownDomain} : ${cmp.why}.`,
          points: 45,
        });
      } else if (!FREE_PROVIDERS.has(sender.domain)) {
        push({
          category: "expediteur",
          severity: "high",
          title: "Domaine inconnu pour ce fournisseur",
          detail: `Le fournisseur écrit normalement depuis ${knownDomain}, pas ${sender.domain}.`,
          points: 20,
        });
      }
    }
    if (replyTo && replyTo.domain !== sender.domain) {
      push({
        category: "expediteur",
        severity: "high",
        title: "Les réponses partent ailleurs",
        detail: `Si vous répondez, votre message ira à ${replyTo.address}, pas à l'expéditeur affiché.`,
        points: 25,
      });
    }
  }

  // ---------- Domaine (DNS, âge) en parallèle avec l'IA ----------
  const factsPromise =
    sender && !FREE_PROVIDERS.has(sender.domain) ? domainFactsFor(sender.domain) : Promise.resolve(null);

  // ---------- IBAN ----------
  const ibanCandidates = [input.iban, ...findIbans(`${input.subject}\n${input.body}`)]
    .filter(Boolean)
    .map(normalizeIban);
  const ibanRaw = ibanCandidates.find((c) => !knownIban || c !== knownIban.normalized) ?? ibanCandidates[0];
  let iban = ibanRaw ? analyzeIban(ibanRaw) : null;

  const ibanSignals = (info: IbanInfo) => {
    if (!info.valid) {
      push({
        category: "iban",
        severity: "critical",
        title: "IBAN invalide",
        detail: info.reason ?? "Cet IBAN n'existe pas.",
        points: 40,
      });
      return;
    }
    if (knownIban?.valid) {
      if (info.normalized === knownIban.normalized) {
        push({
          category: "iban",
          severity: "ok",
          title: "IBAN identique à celui enregistré",
          detail: `Même compte que d'habitude (${info.formatted}).`,
          points: 0,
        });
      } else {
        push({
          category: "iban",
          severity: "critical",
          title: "Le RIB a changé",
          detail: `L'IBAN demandé (${info.formatted}) n'est pas celui que vous payez d'habitude (${knownIban.formatted}).`,
          points: 45,
        });
      }
    }
    const homeCountry = knownIban?.valid ? knownIban.country : "FR";
    if (info.country !== homeCountry) {
      push({
        category: "iban",
        severity: "high",
        title: `Compte à l'étranger (${info.countryName})`,
        detail: `Le fournisseur est en ${knownIban?.valid ? knownIban.countryName : "France"}, mais l'argent partirait vers un compte en ${info.countryName}.`,
        points: 25,
      });
    } else if (info.bankName && knownIban?.bankName && info.bankName !== knownIban.bankName) {
      push({
        category: "iban",
        severity: "medium",
        title: "Banque différente",
        detail: `Le fournisseur était chez ${knownIban.bankName}, le nouveau compte est chez ${info.bankName}.`,
        points: 5,
      });
    }
  };
  if (iban) ibanSignals(iban);

  // ---------- IA ----------
  const factsForAi = await factsPromise;
  let ai: AiReview | null = null;
  let aiNote: string | undefined;
  try {
    ai = await aiReview({
      input,
      attachment,
      findings: signals,
      domainFacts: factsForAi,
      knownIban: knownIban?.formatted ?? null,
    });
  } catch (err) {
    aiNote = err instanceof Error ? err.message : "Analyse IA indisponible";
  }

  // L'IBAN peut venir de la facture jointe (lue par l'IA).
  if (!iban && ai?.extracted.iban) {
    iban = analyzeIban(ai.extracted.iban);
    ibanSignals(iban);
  }
  if (!iban) {
    push({
      category: "iban",
      severity: "low",
      title: "Aucun IBAN trouvé",
      detail: "Ajoutez l'IBAN ou la facture pour vérifier le compte bénéficiaire.",
      points: 0,
    });
  }

  // ---------- Domaine ----------
  const facts = factsForAi;
  if (facts) {
    const sim = facts.simulated;
    if (facts.errors.length && !facts.exists) {
      push({
        category: "domaine",
        severity: "low",
        title: "Vérification DNS impossible",
        detail: "Le réseau n'a pas répondu, on n'a pas pu contrôler le domaine.",
        points: 0,
      });
    } else if (!facts.exists) {
      push({
        category: "domaine",
        severity: "critical",
        title: "Ce domaine n'existe pas",
        detail: `${facts.domain} n'est enregistré nulle part : l'adresse est forcément falsifiée.`,
        points: 30,
        simulated: sim,
      });
    } else {
      if (facts.ageDays !== null) {
        if (facts.ageDays < 30) {
          push({
            category: "domaine",
            severity: "critical",
            title: `Domaine créé ${formatAge(facts.ageDays)}`,
            detail: "Les fraudeurs achètent un domaine sosie quelques jours avant l'attaque.",
            points: 35,
            simulated: sim,
          });
        } else if (facts.ageDays < 180) {
          push({
            category: "domaine",
            severity: "medium",
            title: `Domaine récent (créé ${formatAge(facts.ageDays)})`,
            detail: "Un fournisseur installé a généralement un domaine ancien.",
            points: 15,
            simulated: sim,
          });
        } else {
          push({
            category: "domaine",
            severity: "ok",
            title: `Domaine ancien (créé ${formatAge(facts.ageDays)})`,
            detail: "L'ancienneté est un bon signe, mais ne protège pas d'une boîte mail piratée.",
            points: 0,
            simulated: sim,
          });
        }
      }
      if (!facts.spf.present && !facts.dmarc.present) {
        push({
          category: "domaine",
          severity: "medium",
          title: "Aucune protection anti-usurpation",
          detail: "Ni SPF ni DMARC : n'importe qui peut envoyer des emails au nom de ce domaine.",
          points: 10,
          simulated: sim,
        });
      } else if (facts.dmarc.policy === "reject" || facts.dmarc.policy === "quarantine") {
        push({
          category: "domaine",
          severity: "ok",
          title: "Domaine protégé contre l'usurpation",
          detail: `SPF ${facts.spf.present ? "présent" : "absent"}, DMARC en mode « ${facts.dmarc.policy} ».`,
          points: 0,
          simulated: sim,
        });
      }
    }
  }

  // ---------- Message ----------
  if (ai) {
    let aiPoints = 0;
    for (const s of ai.signals) {
      const pts = Math.min(AI_POINTS[s.severity], AI_CAP - aiPoints);
      aiPoints += pts;
      signals.push({
        category: "message",
        severity: s.severity,
        title: s.title,
        detail: s.detail,
        points: pts,
        source: "ia",
      });
    }
  } else {
    let pts = 0;
    for (const p of MESSAGE_PATTERNS) {
      if (p.re.test(`${input.subject}\n${input.body}`) && pts < 30) {
        push({ category: "message", severity: "medium", title: p.title, detail: p.detail, points: 10 });
        pts += 10;
      }
    }
  }

  const score = Math.min(
    100,
    signals.reduce((sum, s) => sum + s.points, 0),
  );
  const verdict: Verdict = score >= 50 ? "stop" : score >= 20 ? "vigilance" : "ok";
  const headline =
    verdict === "stop"
      ? "STOP. Ne payez pas."
      : verdict === "vigilance"
        ? "Prudence : vérifiez avant de payer."
        : "Rien d'anormal détecté.";

  const fallbackActions =
    verdict === "ok"
      ? [
          "Vous pouvez traiter ce paiement normalement.",
          "Gardez le réflexe : tout changement de RIB se vérifie par téléphone.",
        ]
      : [
          "Ne faites aucun virement pour l'instant.",
          "Appelez le fournisseur au numéro que vous connaissez déjà (pas celui de l'email).",
          "Ne répondez pas à cet email et prévenez votre responsable.",
        ];

  const fallbackSummary =
    verdict === "ok"
      ? "Les vérifications n'ont rien relevé d'inhabituel sur l'expéditeur, le domaine et le compte bancaire."
      : `${signals.filter((s) => s.points > 0).length} signaux d'alerte relevés. ${
          signals
            .filter((s) => s.severity === "critical")
            .map((s) => s.title)
            .join(", ") || "Plusieurs indices"
        } : ce paiement doit être vérifié par téléphone avant tout virement.`;

  return {
    score,
    verdict,
    headline,
    summary: ai?.summary || fallbackSummary,
    actions: ai?.actions.length ? ai.actions : fallbackActions,
    signals,
    iban,
    sender,
    domainFacts: facts,
    ai: { used: Boolean(ai), note: aiNote },
    durationMs: Date.now() - started,
  };
}
