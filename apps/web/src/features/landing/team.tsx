import { CodeIcon, ExternalIcon } from "./icons";
import page from "./landing.module.css";
import styles from "./team.module.css";

const PROFILE = "https://github.com/lothngassa";
const REPO = "https://github.com/lothngassa/bouclier";

/**
 * L'équipe (#31) : une seule personne, et la méthode que le dépôt montre. Pas de photo ni de rôle
 * inventé : le nom, le profil public et le code source.
 */
export function Team() {
  return (
    <section aria-labelledby="equipe" className={page.section}>
      <div className={page.head}>
        <div>
          <p className={page.kicker}>L&apos;équipe</p>
          <h2 id="equipe" className={page.title}>
            Un seul développeur, chaque étape vérifiable.
          </h2>
        </div>
        <p className={page.intro}>
          Bouclier a été construit pendant la Vibe Coding Arena II, à EuraTechnologies les 5 et 6 décembre
          2026 (Arena 3, «&nbsp;Shield the Business&nbsp;»), avec Claude Code. Chaque changement passe par un
          ticket, une pull request et une CI verte.
        </p>
      </div>

      <div className={styles.card}>
        <span className={styles.monogram} aria-hidden="true">
          LN
        </span>
        <div>
          <h3 className={styles.name}>Loth Ngassa</h3>
          <p className={styles.role}>Conçoit et construit Bouclier, seul.</p>
        </div>
        <ul className={styles.links}>
          <li>
            <a href={PROFILE} target="_blank" rel="noopener noreferrer" className={styles.pill}>
              Profil GitHub
              <ExternalIcon />
              <span className="sr-only"> (nouvel onglet)</span>
            </a>
          </li>
          <li>
            <a href={REPO} target="_blank" rel="noopener noreferrer" className={styles.pill}>
              <CodeIcon />
              Code source
              <ExternalIcon />
              <span className="sr-only"> (nouvel onglet)</span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
