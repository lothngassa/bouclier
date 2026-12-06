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

/** Battle : les parties 01 à 03 en 3 minutes. Finale : les huit en 5 minutes (formation au pitch). */
export type PitchVersion = "battle" | "finale";

interface SlideSpec {
  readonly title: string;
  /** Partie ajoutée pour le jury final : absente de la version battle (#83). */
  readonly finaleOnly?: boolean;
  readonly node: (n: number) => ReactNode;
}

/**
 * Les diapositives du pitch, puis « Merci ». En battle : problème, solution, démo, sans l'équipe ;
 * en finale : les huit parties, photos comprises. Chaque chiffre vient du code ou de docs/pitch : le 60 % de
 * MARKET_FACTS, le nombre de règles du catalogue, l'audit de docs/security/cybedefend.md, les
 * chiffres du dépôt mesurés le 6 décembre 2026 à 9 h.
 */
export function pitchSlides(version: PitchVersion): readonly DeckSlide[] {
  const rules = ruleCatalog().length;
  const pme = MARKET_FACTS[0];
  if (!pme) throw new Error("Le chiffre de la diapositive 01 vient de MARKET_FACTS (content/sources.ts).");
  const odoxa = SOURCES.allianz;
  const osmp = SOURCES.osmp;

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
      finaleOnly: true,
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
      finaleOnly: true,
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
      finaleOnly: true,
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
      finaleOnly: true,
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
      finaleOnly: true,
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
  return all
    .filter((slide) => version === "finale" || !slide.finaleOnly)
    .map((slide, i) => ({ title: slide.title, node: slide.node(i + 1) }));
}
