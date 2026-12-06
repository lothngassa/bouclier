import { MemberPhoto } from "@/components/site/member-photo";
import { TEAM } from "@/content/team";
import { CodeIcon, ExternalIcon } from "./icons";
import page from "./landing.module.css";
import styles from "./team.module.css";

const REPO = "https://github.com/lothngassa/bouclier";

/**
 * L'équipe (#31, #79) : les trois membres, photo, nom et rôle quand il est connu (liste dans
 * src/content/team.ts, partagée avec /pitch), puis la méthode que le dépôt montre.
 */
export function Team() {
  return (
    <section aria-labelledby="equipe" className={page.section}>
      <div className={page.head}>
        <div>
          <p className={page.kicker}>L&apos;équipe</p>
          <h2 id="equipe" className={page.title}>
            Une équipe, chaque étape vérifiable.
          </h2>
        </div>
        <p className={page.intro}>
          Bouclier a été construit en équipe pendant la Vibe Coding Arena II, à EuraTechnologies les 5 et 6
          décembre 2026 (Arena 3, «&nbsp;Shield the Business&nbsp;»), avec Claude Code. Chaque changement
          passe par un ticket, une pull request et une CI verte.
        </p>
      </div>

      <ul className={styles.members}>
        {TEAM.map((member) => (
          <li key={member.name} className={styles.card}>
            <MemberPhoto member={member} className={styles.photo} sizes="(min-width: 64rem) 144px, 104px" />
            <div className={styles.who}>
              <h3 className={styles.name}>{member.name}</h3>
              {member.role ? <p className={styles.role}>{member.role}</p> : null}
              {member.github ? (
                <a href={member.github} target="_blank" rel="noopener noreferrer" className={styles.pill}>
                  Profil GitHub
                  <ExternalIcon />
                  <span className="sr-only"> (nouvel onglet)</span>
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <p className={styles.source}>
        <a href={REPO} target="_blank" rel="noopener noreferrer" className={styles.pill}>
          <CodeIcon />
          Code source
          <ExternalIcon />
          <span className="sr-only"> (nouvel onglet)</span>
        </a>
      </p>
    </section>
  );
}
