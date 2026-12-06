import { ruleCatalog } from "@bouclier/core";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { MemberPhoto } from "@/components/site/member-photo";
import { Wordmark } from "@/components/site/wordmark";
import { ArrowRightIcon, BankIcon, GlobeIcon, MessageIcon, SenderIcon } from "@/components/ui/icons";
import { MARKET_FACTS, SOURCES } from "@/content/sources";
import { TEAM } from "@/content/team";
import { CoveredIcon, ExternalIcon, NotCoveredIcon } from "@/features/landing/icons";
import type { DeckSlide } from "./deck";
import styles from "./pitch.module.css";

const SITE = "https://bouclier-jet.vercel.app";
const AUDIT = "https://github.com/lothngassa/bouclier/blob/main/docs/security/cybedefend.md";

/** Une diapositive : le logo, la partie du pitch, un titre, puis le contenu. */
function Slide({
  n,
  part,
  title,
  huge = false,
  children,
}: {
  n: number;
  part?: string;
  title: ReactNode;
  /** Titre très court (« Démo en direct », « Merci. ») : écrit en grand. */
  huge?: boolean;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`diapo-${n}`} className={styles.slide}>
      <header className={styles.top}>
        <div className={styles.logo}>
          <Wordmark />
        </div>
        {part ? <p className={styles.part}>{part}</p> : null}
      </header>
      <h2
        id={`diapo-${n}`}
        tabIndex={-1}
        className={huge ? `${styles.title} ${styles.titleHuge}` : styles.title}
      >
        {title}
      </h2>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.inlineLink}>
      {children}
      <ExternalIcon />
      <span className="sr-only"> (nouvel onglet)</span>
    </a>
  );
}

function Qr({ className }: { className?: string }) {
  return (
    <Image
      src="/pitch/qr-bouclier.svg"
      alt="QR code vers bouclier-jet.vercel.app"
      width={370}
      height={370}
      unoptimized
      className={className}
    />
  );
}

const READINGS = [
  {
    title: "L'expéditeur",
    text: "Adresse sosie, messagerie gratuite, réponses détournées.",
    Glyph: SenderIcon,
  },
  { title: "Le domaine", text: "Date de création, protections SPF et DMARC.", Glyph: GlobeIcon },
  {
    title: "Le compte bancaire",
    text: "Pays, banque, et surtout : est-ce le RIB habituel ?",
    Glyph: BankIcon,
  },
  { title: "Le message", text: "Urgence, secret, « ne m'appelez pas ».", Glyph: MessageIcon },
] as const;

/** Slide 01 du battle (#87) : les chiffres de l'étude Odoxa pour Allianz Trade, juin 2026. */
const BATTLE_FACTS = [
  { value: "60\u00a0%", label: "des PME ont subi une tentative de fraude en un an" },
  { value: "42\u00a0%", label: "des entreprises visées l'ont été par un faux fournisseur ou un faux RIB" },
  { value: "41\u00a0%", label: "seulement rappellent le fournisseur quand son RIB change" },
] as const;

/**
 * Slide 02 du battle : les trois verdicts, chacun avec son libellé (jamais la couleur seule). Le
 * verdict favorable porte la mention fixe du moteur (NO_GUARANTEE) : jamais une garantie.
 */
const BATTLE_VERDICTS = [
  { tone: "stop", label: "STOP", text: "Ne payez pas." },
  { tone: "verify", label: "À VÉRIFIER", text: "Appelez d'abord le fournisseur." },
  { tone: "clear", label: "AUCUN SIGNAL MAJEUR", text: "Ce résultat ne garantit pas l'absence de fraude." },
] as const;

/** Battle : les parties 01 à 03 en 3 minutes. Finale : les huit en 5 minutes (formation au pitch). */
export type PitchVersion = "battle" | "finale";

interface SlideSpec {
  readonly title: string;
  readonly node: (n: number) => ReactNode;
}

/**
 * Les diapositives du pitch. En battle : les trois slides préparées par l'équipe (#87), texte mot
 * pour mot ; en finale : les huit parties puis « Merci », photos comprises. Chaque chiffre vient du code ou de docs/pitch : le 60 % de
 * MARKET_FACTS, le nombre de règles du catalogue, l'audit de docs/security/cybedefend.md, les
 * chiffres du dépôt mesurés le 6 décembre 2026 à 9 h.
 */
export function pitchSlides(version: PitchVersion): readonly DeckSlide[] {
  const rules = ruleCatalog().length;
  const pme = MARKET_FACTS[0];
  if (!pme) throw new Error("Le chiffre de la diapositive 01 vient de MARKET_FACTS (content/sources.ts).");
  const odoxa = SOURCES.allianz;
  const osmp = SOURCES.osmp;

  const battle: readonly SlideSpec[] = [
    {
      title: "Problème",
      node: (n: number) => (
        <Slide n={n} part="01 Le problème" title={<>Lundi matin&nbsp;: «&nbsp;Notre RIB a changé&nbsp;»</>}>
          <div className={styles.problem}>
            <figure className={styles.fact}>
              <p className={`${styles.factValue} ${styles.factValueBattle}`}>48&nbsp;000&nbsp;€</p>
              <figcaption>
                <p className={styles.factLabel}>
                  payés depuis sa vraie adresse email… et partis chez un fraudeur qui avait piraté sa
                  messagerie.
                </p>
              </figcaption>
            </figure>
            <div className={styles.question}>
              <p className={styles.kicker}>Une question</p>
              <p className={styles.questionText}>
                Qui, dans cette salle, rappelle son fournisseur à chaque changement de RIB&nbsp;?
              </p>
            </div>
          </div>
          <ul className={styles.stats}>
            {BATTLE_FACTS.map(({ value, label }) => (
              <li key={value} className={styles.stat}>
                <p className={styles.statValue}>{value}</p>
                <p className={styles.cardText}>{label}</p>
              </li>
            ))}
          </ul>
          <p className={styles.source}>
            Source : {odoxa.publisher}, «&nbsp;La fraude en entreprise&nbsp;», {odoxa.date}
          </p>
        </Slide>
      ),
    },
    {
      title: "Solution",
      node: (n: number) => (
        <Slide
          n={n}
          part="02 La solution"
          title="Avant de payer, vérifiez que votre fournisseur est toujours votre fournisseur"
        >
          <p className={styles.lead}>
            Le comptable colle l&apos;email qui demande le paiement. Bouclier le compare à ce qu&apos;il sait
            du fournisseur et répond en moins d&apos;une seconde&nbsp;:
          </p>
          <ul className={styles.verdicts}>
            {BATTLE_VERDICTS.map(({ tone, label, text }) => (
              <li key={tone} className={styles.verdict} data-tone={tone}>
                <p className={styles.verdictLabel}>{label}</p>
                <p className={styles.verdictText}>{text}</p>
              </li>
            ))}
          </ul>
          <p className={styles.lead}>
            Chaque alerte cite la phrase de l&apos;email qui la prouve. {rules} règles fixes décident&nbsp;;
            l&apos;IA, en second lecteur, ne peut jamais baisser l&apos;alerte.
          </p>
        </Slide>
      ),
    },
    {
      title: "Conclusion",
      node: (n: number) => (
        <Slide n={n} title="Un email peut être authentique, et le paiement frauduleux.">
          <div className={styles.thanks}>
            <div>
              <p className={styles.punch}>Bouclier le voit avant que l&apos;argent parte.</p>
              <p className={styles.lead}>Scannez, collez un email.</p>
              <a href={SITE} className={styles.url}>
                bouclier-jet.vercel.app
              </a>
            </div>
            <Qr className={styles.qrLarge} />
          </div>
        </Slide>
      ),
    },
  ];

  const all: readonly SlideSpec[] = [
    {
      title: "Problème",
      node: (n: number) => (
        <Slide
          n={n}
          part="01 Problème"
          title="Lundi matin, Sophie paie le nouvel IBAN de son imprimeur. L'imprimeur n'a jamais écrit ce mail."
        >
          <div className={styles.problem}>
            <figure className={styles.fact}>
              <p className={styles.factValue}>
                {pme.value}
                {" "}
                {pme.unit}
              </p>
              <figcaption>
                <p className={styles.factLabel}>{pme.label}</p>
                <p className={styles.source}>
                  Source : {odoxa.publisher}, «&nbsp;La fraude en entreprise&nbsp;», {odoxa.date}, diapositive
                  6
                </p>
              </figcaption>
            </figure>
            <div className={styles.question}>
              <p className={styles.kicker}>Une question</p>
              <p className={styles.questionText}>
                Qui ici vérifie le RIB d&apos;un fournisseur avant de payer&nbsp;?
              </p>
            </div>
          </div>
        </Slide>
      ),
    },
    {
      title: "Solution",
      node: (n: number) => (
        <Slide
          n={n}
          part="02 Solution"
          title="Avec Bouclier, on colle l'email, on obtient un verdict expliqué avant de payer."
        >
          <p className={styles.kicker}>Quatre lectures</p>
          <ol className={styles.readings}>
            {READINGS.map(({ title, text, Glyph }) => (
              <li key={title} className={styles.card}>
                <span className={styles.icon} aria-hidden="true">
                  <Glyph />
                </span>
                <p className={styles.cardTitle}>{title}</p>
                <p className={styles.cardText}>{text}</p>
              </li>
            ))}
          </ol>
          <p className={styles.lead}>
            Un verdict : Stop, À vérifier ou Aucun signal majeur, chaque raison citée dans l&apos;email.
          </p>
        </Slide>
      ),
    },
    {
      title: "Démo",
      node: (n: number) => (
        <Slide n={n} part="03 Démo" title="Démo en direct" huge>
          <div className={styles.demo}>
            <Link href="/analyser" className={styles.demoButton}>
              Ouvrir l&apos;atelier
              <span className={styles.demoPath}>/analyser</span>
              <ArrowRightIcon strokeWidth={2} />
            </Link>
          </div>
        </Slide>
      ),
    },
    {
      title: "Pourquoi maintenant",
      node: (n: number) => (
        <Slide
          n={n}
          part="04 Pourquoi maintenant"
          title="Depuis octobre 2025, votre banque vérifie le nom du bénéficiaire. Mais personne ne lit l'email."
        >
          <div className={styles.compare}>
            <div className={styles.card}>
              <p className={styles.kicker}>La banque vérifie</p>
              <ul className={styles.marks}>
                <li>
                  <CoveredIcon className={styles.markYes} />
                  Que le nom correspond au compte
                </li>
              </ul>
            </div>
            <div className={styles.card}>
              <p className={styles.kicker}>Elle ne voit pas</p>
              <ul className={styles.marks}>
                <li>
                  <NotCoveredIcon className={styles.markNo} />
                  L&apos;email
                </li>
                <li>
                  <NotCoveredIcon className={styles.markNo} />
                  Le compte que vous payez d&apos;habitude
                </li>
                <li>
                  <NotCoveredIcon className={styles.markNo} />
                  Les virements internationaux
                </li>
              </ul>
            </div>
          </div>
          <p className={styles.punch}>Votre banque vérifie le nom. Bouclier lit le mail.</p>
          <p className={styles.source}>
            Source : {osmp.publisher}, «&nbsp;{osmp.title}&nbsp;», {osmp.date}, page 33
          </p>
        </Slide>
      ),
    },
    {
      title: "Choix techniques",
      node: (n: number) => (
        <Slide n={n} part="05 Choix techniques" title="L'IA explique. Elle ne décide pas.">
          <div className={styles.tech}>
            <div className={styles.fact}>
              <p className={styles.factValue}>{rules}</p>
              <p className={styles.factLabel}>règles déterministes, expliquées en français</p>
              <p className={styles.cardText}>
                Un moteur pur : le même email donne le même verdict. Chaque signal dit ce qu&apos;il a vu, où,
                et pourquoi c&apos;est grave.
              </p>
            </div>
            <ul className={styles.points}>
              <li>
                <p className={styles.cardTitle}>L&apos;IA en second lecteur</p>
                <p className={styles.cardText}>Elle peut ajouter une alerte, jamais en retirer une.</p>
              </li>
              <li>
                <p className={styles.cardTitle}>Rien n&apos;est conservé</p>
                <p className={styles.cardText}>Aucune base de données, aucun compte à créer.</p>
              </li>
              <li>
                <p className={styles.cardTitle}>Public de bout en bout</p>
                <p className={styles.cardText}>
                  Un site public et une API publique : <code>/api/v1/rules</code> publie le catalogue.
                </p>
              </li>
            </ul>
          </div>
        </Slide>
      ),
    },
    {
      title: "Preuves",
      node: (n: number) => (
        <Slide n={n} part="06 Preuves" title="Ne nous croyez pas sur parole : vérifiez.">
          <div className={`${styles.card} ${styles.audit}`}>
            <p className={styles.cardTitle}>Audit CybeDefend, l&apos;outil du partenaire de l&apos;arène</p>
            <ol className={styles.passes}>
              <li>
                <p className={styles.kicker}>Première passe</p>
                <p className={styles.passText}>12 constats élevés, 2 failles prouvées par un test</p>
              </li>
              <li aria-hidden="true" className={styles.arrow}>
                <ArrowRightIcon strokeWidth={2} />
              </li>
              <li>
                <p className={styles.kicker}>Correctifs</p>
                <p className={styles.passText}>Tout corrigé, en deux pull requests</p>
              </li>
              <li aria-hidden="true" className={styles.arrow}>
                <ArrowRightIcon strokeWidth={2} />
              </li>
              <li>
                <p className={styles.kicker}>Deuxième passe</p>
                <p className={styles.passText}>
                  <strong className={styles.ship}>SHIP</strong> 0 critique, 0 élevé
                </p>
              </li>
            </ol>
            <p className={styles.cardText}>
              <ExternalLink href={AUDIT}>Lire l&apos;audit : docs/security/cybedefend.md</ExternalLink>
            </p>
          </div>
          <div className={styles.duo}>
            <div className={styles.card}>
              <p className={styles.cardTitle}>Scans automatiques dans la CI publique</p>
              <p className={styles.cardText}>
                CodeQL, gitleaks et audit des dépendances, à chaque pull request.
              </p>
            </div>
            <div className={styles.card}>
              <p className={styles.cardTitle}>Accessibilité contrôlée dans la CI</p>
              <p className={styles.cardText}>
                WCAG 2.2 AA avec axe-core, thèmes clair et sombre, ordinateur et téléphone.
              </p>
            </div>
          </div>
        </Slide>
      ),
    },
    {
      title: "Où on va",
      node: (n: number) => (
        <Slide n={n} part="07 Marché, concurrents, modèle" title="Où on va">
          <div className={styles.market}>
            <div className={styles.card}>
              <p className={styles.kicker}>Aujourd&apos;hui</p>
              <p className={styles.cardTitle}>
                Gratuit aujourd&apos;hui : le test de domaine comme porte d&apos;entrée.
              </p>
              <p className={styles.cardText}>
                Ni client ni prix pour l&apos;instant : c&apos;est la question à tester après le hackathon.
              </p>
            </div>
            <div className={styles.card}>
              <p className={styles.kicker}>Pour qui</p>
              <p className={styles.cardTitle}>Les PME, directement.</p>
              <p className={styles.cardText}>Et les experts-comptables qui les accompagnent.</p>
            </div>
            <div className={styles.card}>
              <p className={styles.kicker}>Face à l&apos;existant</p>
              <p className={styles.cardTitle}>
                La banque vérifie le nom, les outils d&apos;IBAN vérifient le compte.
              </p>
              <p className={styles.cardText}>Bouclier lit le mail : l&apos;adresse, le domaine, le ton.</p>
            </div>
          </div>
          <div className={styles.next}>
            <p className={styles.kicker}>Ensuite</p>
            <ol className={styles.steps}>
              <li>Retenir l&apos;IBAN habituel de chaque fournisseur, dans le navigateur, sans serveur.</li>
              <li>Activer la relecture IA en production et mesurer sa valeur.</li>
              <li>Lire les mails directement dans la messagerie.</li>
            </ol>
          </div>
        </Slide>
      ),
    },
    {
      title: "Équipe",
      node: (n: number) => (
        <Slide n={n} part="08 Équipe" title="En 32 heures, on a déjà fait ça.">
          <div className={styles.team}>
            <ul className={styles.members}>
              {TEAM.map((member) => (
                <li key={member.name}>
                  <MemberPhoto
                    member={member}
                    className={styles.photo}
                    sizes="(min-width: 1600px) 360px, 22vw"
                  />
                  <p className={styles.memberName}>{member.name}</p>
                  {member.role ? <p className={styles.memberRole}>{member.role}</p> : null}
                </li>
              ))}
            </ul>
            <div>
              <ul className={styles.facts}>
                <li>
                  <strong>29</strong> pull requests fusionnées
                </li>
                <li>
                  <strong>150</strong> commits sur main
                </li>
                <li>
                  <strong>Un site public</strong>, sans compte
                </li>
                <li>
                  <strong>L&apos;audit CybeDefend</strong> passé
                </li>
              </ul>
              <p className={styles.measured}>Chiffres du dépôt mesurés le 6 décembre 2026 à 9 h.</p>
            </div>
            <figure className={styles.qr}>
              <Qr className={styles.qrImage} />
              <figcaption>bouclier-jet.vercel.app</figcaption>
            </figure>
          </div>
        </Slide>
      ),
    },
    {
      title: "Merci",
      node: (n: number) => (
        <Slide n={n} title="Merci." huge>
          <div className={styles.thanks}>
            <div>
              <a href={SITE} className={styles.url}>
                bouclier-jet.vercel.app
              </a>
              <p className={styles.punch}>Votre banque vérifie le nom. Bouclier lit le mail.</p>
            </div>
            <Qr className={styles.qrLarge} />
          </div>
        </Slide>
      ),
    },
  ];
  return (version === "battle" ? battle : all).map((slide, i) => ({
    title: slide.title,
    node: slide.node(i + 1),
  }));
}
