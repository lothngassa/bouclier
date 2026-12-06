import styles from "./demo-video.module.css";
import page from "./landing.module.css";

/** Fichiers déposés dans public/video : la vidéo, son affiche et ses sous-titres WebVTT. */
const VIDEO = "/video/bouclier-demo.mp4";
const POSTER = "/video/bouclier-demo-affiche.jpg";
const CAPTIONS = "/video/bouclier-demo.vtt";

/**
 * La démo filmée (#31, #32). Elle se lance à la demande, sans le son : les sous-titres sont
 * incrustés dans l'image. La piste WebVTT reste proposée aux lecteurs d'écran et à qui veut un
 * texte net, sans être activée d'office, pour ne pas doubler ceux de l'image.
 */
export function DemoVideo() {
  return (
    <section aria-labelledby="demo" className={page.section}>
      <div className={page.head}>
        <div>
          <p className={page.kicker}>Démonstration</p>
          <h2 id="demo" className={page.title}>
            La démo en deux minutes.
          </h2>
        </div>
        <p className={page.intro}>
          Les scénarios de l&apos;atelier, du faux fournisseur à la vraie facture, puis le test d&apos;un
          domaine : le parcours tel qu&apos;il se fait sur le site, sans compte.
        </p>
      </div>

      <figure className={styles.player}>
        <div className={styles.frame}>
          <video
            className={styles.video}
            controls
            muted
            playsInline
            preload="metadata"
            poster={POSTER}
            width={1920}
            height={1080}
          >
            <source src={VIDEO} type="video/mp4" />
            <track kind="captions" src={CAPTIONS} srcLang="fr" label="Français" />
            <p>
              Votre navigateur ne lit pas cette vidéo : <a href={VIDEO}>télécharger la démo au format MP4</a>.
            </p>
          </video>
        </div>
        <figcaption className={styles.note}>
          Lecture sans le son : les sous-titres sont dans l&apos;image.
        </figcaption>
      </figure>
    </section>
  );
}
