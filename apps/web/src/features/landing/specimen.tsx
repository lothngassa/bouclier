import { analyzePayment, type AnalysisReport, type Category } from "@bouclier/core";
import { fixtureDependencies, SCENARIO_REQUESTS } from "@bouclier/core/demo";
import { BrandShield } from "@/components/shell/brand-mark";
import {
  AlertMarkIcon,
  ArrowRightIcon,
  BankIcon,
  CheckIcon,
  GlobeIcon,
  HomeSolidIcon,
  LayersIcon,
  MessageIcon,
  ReportIcon,
  SearchIcon,
  SenderIcon,
  SlidersIcon,
} from "@/components/ui/icons";
import { SEVERITY_LABEL } from "@/components/ui/severity-badge";
import { Annotated } from "@/features/analysis/email-document";
import { annotationsOf } from "@/features/analysis/highlight";
import overview from "@/features/overview/overview.module.css";
import { ScoreRing, VERDICT_HEADLINE, VerdictBadge } from "@/features/overview/parts";
import { cn } from "@/lib/cn";
import styles from "./hero.module.css";
import { MailIcon, MoonIcon } from "./icons";

/**
 * Le spécimen n'est pas une maquette : c'est le vrai moteur, exécuté au build sur le scénario
 * de démonstration (domaines fictifs, DNS simulé). Mis en cache, il ne coûte rien à l'affichage.
 * Un seul rapport alimente l'email annoté et le verdict du téléphone.
 */
async function specimenReport(): Promise<AnalysisReport> {
  "use cache";
  return analyzePayment(SCENARIO_REQUESTS.fakeSupplier, fixtureDependencies());
}

const CHECKS: readonly { category: Category; label: string; Glyph: typeof BankIcon }[] = [
  { category: "iban", label: "Compte bancaire", Glyph: BankIcon },
  { category: "sender", label: "Expéditeur", Glyph: SenderIcon },
  { category: "domain", label: "Domaine", Glyph: GlobeIcon },
  { category: "message", label: "Message", Glyph: MessageIcon },
];

/** Phrase sous le verdict, mêmes seuils que le téléphone de la Vue d'ensemble. */
function riskLead(score: number): string {
  if (score >= 85) return "Risque de fraude très élevé.";
  if (score >= 55) return "Risque de fraude élevé.";
  if (score >= 20) return "Un contrôle est nécessaire.";
  return "Aucun signal majeur, sans garantie.";
}

/** Barre d'onglets de l'application, telle qu'elle apparaît sur le téléphone. */
const TABS = [
  { label: "Accueil", Glyph: HomeSolidIcon, state: "active" },
  { label: "Analyses", Glyph: SearchIcon, state: "" },
  { label: "Fournis.", Glyph: LayersIcon, state: "soon" },
  { label: "Règles", Glyph: SlidersIcon, state: "" },
] as const;

function PhoneVerdict({ report }: Readonly<{ report: AnalysisReport }>) {
  return (
    <div className={styles.phone} role="group" aria-label="Le verdict de Bouclier sur cet email">
      <div className={`${overview.page} ${styles.screen}`}>
        <span className={styles.island} aria-hidden="true" />
        <div className={styles.phoneHeader} aria-hidden="true">
          <span className={styles.phoneBrand}>
            <BrandShield className={styles.phoneShield} />
            <span className={styles.phoneBrandText}>
              <span className={styles.phoneBrandName}>Bouclier</span>
              <span className={styles.phoneBrandTag}>PROOF ENGINE</span>
            </span>
          </span>
          <span className={styles.phoneToggle}>
            <MoonIcon className={styles.moon} />
            <svg
              viewBox="0 0 24 24"
              className={styles.sun}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
            </svg>
          </span>
        </div>

        <div className={`${overview.mobile} ${styles.verdict}`}>
          <ScoreRing score={report.score} />
          <VerdictBadge verdict={report.verdict} className={overview.mobileBadge} />
          <p className={overview.mobileTitle}>{VERDICT_HEADLINE[report.verdict]}</p>
          <p className={overview.mobileLead}>{riskLead(report.score)}</p>
          <ul className={overview.checks} aria-label="Contrôles">
            {CHECKS.map(({ category, label, Glyph }) => {
              const alert = report.findings.some((f) => f.category === category && f.severity !== "pass");
              return (
                <li key={category} className={overview.check}>
                  <Glyph />
                  <span>{label}</span>
                  {alert ? (
                    <AlertMarkIcon className={overview.checkAlert} strokeWidth={4} />
                  ) : (
                    <CheckIcon className={overview.checkOk} strokeWidth={2.8} />
                  )}
                  <span className="sr-only">{alert ? " : alerte" : " : conforme"}</span>
                </li>
              );
            })}
          </ul>
          <span className={overview.report} aria-hidden="true">
            <ReportIcon />
            Voir le rapport
          </span>
          <p className={overview.demoNote}>Analyse de démonstration</p>
        </div>

        <div className={styles.tabbar} aria-hidden="true">
          {TABS.map(({ label, Glyph, state }) => (
            <span
              key={label}
              className={cn(
                styles.tab,
                state === "active" && styles.tabActive,
                state === "soon" && styles.tabSoon,
              )}
            >
              <Glyph />
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export async function Specimen() {
  const report = await specimenReport();
  const email = SCENARIO_REQUESTS.fakeSupplier.email;
  const annotations = annotationsOf(report.findings);

  return (
    <figure className={styles.visual}>
      <article className={styles.mail} aria-label="Exemple d'email frauduleux annoté">
        <p className={styles.mailTag}>
          <MailIcon />
          L&apos;email reçu
        </p>
        <dl className={styles.mailHead}>
          {(
            [
              ["De", "from", email.from],
              ["Répondre à", "replyTo", email.replyTo],
              ["Objet", "subject", email.subject],
            ] as const
          ).map(([label, field, value]) => (
            <div key={field}>
              <dt>{label}</dt>
              <dd className={field === "subject" ? styles.subject : styles.address}>
                <Annotated text={value} field={field} annotations={annotations} />
              </dd>
            </div>
          ))}
        </dl>
        <div className={styles.mailBody}>
          <Annotated text={email.body} field="body" annotations={annotations} />
        </div>
        <ol className={styles.findings} aria-label="Premiers constats du moteur">
          {annotations.slice(0, 4).map(({ n, finding }) => (
            <li key={n}>
              <span className={styles.findingNumber}>{n}</span>
              <span className={styles.severity} data-severity={finding.severity}>
                {SEVERITY_LABEL[finding.severity]}
              </span>
              <span>{finding.title}</span>
            </li>
          ))}
        </ol>
      </article>
      <span className={styles.arrow} aria-hidden="true">
        <ArrowRightIcon strokeWidth={2} />
      </span>
      <PhoneVerdict report={report} />
      <figcaption className={styles.note}>
        Exemple réel du moteur sur un scénario de démonstration. Les domaines sont fictifs, leurs données DNS
        sont simulées.
      </figcaption>
    </figure>
  );
}
