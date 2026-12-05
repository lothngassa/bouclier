import type { SourceId } from "./sources";

/**
 * Procédure « J'ai déjà payé ». Chaque étape cite sa source officielle.
 * Ordre : ce qui a une chance de récupérer l'argent passe en premier.
 */
export interface EmergencyStep {
  readonly when: string;
  readonly title: string;
  readonly body: string;
  readonly points: readonly string[];
  readonly sources: readonly SourceId[];
}

export const EMERGENCY_STEPS: readonly EmergencyStep[] = [
  {
    when: "Maintenant",
    title: "Appelez votre banque et demandez un rappel des fonds pour fraude",
    body: "Pas un email, un appel. Demandez explicitement un « recall pour motif de fraude » et faites-vous confirmer la demande par écrit.",
    points: [
      "Les chances de récupérer les fonds chutent fortement après les premières heures.",
      "Un rappel pour fraude peut être émis jusqu'à 13 mois après le virement, mais la banque du bénéficiaire a 15 jours ouvrés pour répondre et peut renvoyer un montant partiel.",
      "Un seul rappel est possible par virement : donnez tous les éléments dès le premier appel.",
    ],
    sources: ["epc", "bdfFaq"],
  },
  {
    when: "Dans l'heure",
    title: "Conservez les preuves, sans rien supprimer",
    body: "Gardez l'email frauduleux dans sa forme originale (avec ses en-têtes), la facture, l'ordre de virement et l'avis d'opération.",
    points: [
      "Dans votre messagerie : « Afficher l'original » puis enregistrez le fichier.",
      "Le rapport Bouclier imprimé résume les éléments techniques utiles à l'enquête.",
    ],
    sources: ["ficheReflexe"],
  },
  {
    when: "Dans l'heure",
    title: "Prévenez le vrai fournisseur par un canal sûr",
    body: "Appelez-le au numéro que vous connaissiez déjà, jamais à celui donné dans l'email. Sa messagerie est peut-être piratée et d'autres clients sont visés.",
    points: [
      "Vérifiez aussi votre propre messagerie : règles de transfert inconnues, connexions suspectes.",
      "Changez les mots de passe concernés et activez la double authentification.",
    ],
    sources: ["ficheReflexe"],
  },
  {
    when: "Sous 24 heures",
    title: "Déposez plainte",
    body: "Au commissariat, à la gendarmerie ou par courrier au procureur de la République. La plainte appuie votre demande auprès des banques.",
    points: [
      "Si votre messagerie ou celle du fournisseur a pu être piratée, la plainte peut aussi se déposer en ligne sur THESEE, la plateforme du ministère de l'Intérieur.",
      "Joignez les preuves conservées à l'étape 2.",
    ],
    sources: ["fauxRib", "osmp", "ficheReflexe"],
  },
  {
    when: "Ensuite",
    title: "Faites-vous accompagner",
    body: "Cybermalveillance.gouv.fr et le service 17Cyber orientent vers des prestataires de confiance. Info Escroqueries répond au 0 805 805 817 (appel gratuit).",
    points: [
      "Prévenez votre assureur si vous avez une garantie fraude ou cyber.",
      "La banque n'est pas tenue de rembourser un virement que vous avez vous-même autorisé : la rapidité de l'étape 1 compte plus que tout.",
    ],
    sources: ["cybermalveillance", "ficheReflexe", "bdfFaq"],
  },
];
