import { describe, expect, it } from "vitest";
import type { RuleContext } from "./rule.ts";
import {
  messageBankChange,
  messageDiscouragesVerification,
  messagePretext,
  messageUrgency,
} from "./message.rules.ts";

const ctxFor = (body: string) =>
  ({ request: { supplier: {}, email: { from: "", subject: "", body } } }) as RuleContext;
const fires = (rule: typeof messageBankChange, body: string) => rule.evaluate(ctxFor(body)) !== null;

describe("vocabulaire des règles de message", () => {
  it("reconnaît les annonces de changement de RIB, même reformulées", () => {
    for (const body of [
      "Nouvel IBAN : voir ci-dessous",
      "Nos références bancaires ont été mises à jour.",
      "Suite à notre changement d'établissement bancaire",
      "Nos coordonnées bancaires ont changé.",
      "Merci de noter notre nouvelle domiciliation.",
    ]) {
      expect(fires(messageBankChange, body), body).toBe(true);
    }
  });

  it("reconnaît l'urgence, la dissuasion d'appeler et les prétextes reformulés", () => {
    expect(fires(messageUrgency, "Merci de régler au plus vite.")).toBe(true);
    expect(fires(messageUrgency, "dans les meilleurs délais, ASAP")).toBe(true);
    expect(
      fires(messageDiscouragesVerification, "Notre standard téléphonique est momentanément indisponible."),
    ).toBe(true);
    expect(fires(messageDiscouragesVerification, "Merci de privilégier l’email.")).toBe(true);
    expect(fires(messageDiscouragesVerification, "Évitez de nous appeler cette semaine.")).toBe(true);
    expect(fires(messagePretext, "Notre siège reprend la gestion des encaissements.")).toBe(true);
  });

  it("laisse passer les formulations d'une facture ordinaire", () => {
    const ordinary = [
      "Règlement à 30 jours sur notre compte habituel : FR76 3000 4008 1700 0102 9384 779.",
      "Nos coordonnées bancaires figurent en bas de la facture.",
      "Merci pour votre confiance et à bientôt.",
    ].join("\n");
    for (const rule of [messageBankChange, messageUrgency, messageDiscouragesVerification, messagePretext]) {
      expect(fires(rule, ordinary), rule.id).toBe(false);
    }
  });
});
