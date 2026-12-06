import { describe, expect, it } from "vitest";
import { SCENARIO_REQUESTS, SUPPLIER, fixtureDependencies } from "../demo/scenarios.ts";
import { analyzePayment } from "../engine/pipeline.ts";
import { parseRawEmail } from "./raw-email.ts";

/**
 * Preuves de l'audit CybeDefend (#29, #72) : un fraudeur ne peut pas cacher à l'analyse le texte
 * que le client mail du destinataire affiche.
 *
 * Chaque preuve passe par le chemin de POST /api/v1/analyses : la route appelle
 * parseRawEmail(rawEmail) puis analyzePayment (apps/web/src/app/api/v1/analyses/route.ts), et ses
 * gardes (débit, taille du corps, schéma zod) ne regardent pas la structure MIME. Seuls le DNS,
 * le registre et l'horloge sont remplacés (fixtureDependencies), comme dans les autres tests.
 */
const hijack = SCENARIO_REQUESTS.hijackedMailbox.email;
const NEW_IBAN = "FR7616958000015291736401871";
const htmlOf = (text: string) =>
  text
    .split("\n")
    .map((line) => `<p>${line}</p>`)
    .join("\n");
const headers = [`From: ${hijack.from}`, "Subject: Facture F-2026-121"];

/** Le même message en texte brut seul : ce que Bouclier doit trouver dans chaque cas. */
const control = [...headers, "Content-Type: text/plain; charset=utf-8", "", hijack.body].join("\n");

async function analyse(raw: string) {
  return analyzePayment({ supplier: SUPPLIER, email: parseRawEmail(raw) }, fixtureDependencies());
}

async function expectSameAsControl(raw: string) {
  const expected = await analyse(control);
  const report = await analyse(raw);
  expect(expected.iban?.normalized).toBe(NEW_IBAN);
  expect(report.iban?.normalized).toBe(NEW_IBAN);
  expect(report.verdict).toBe(expected.verdict);
}

describe("le texte que voit le destinataire est analysé (#72)", () => {
  it("test_security_iban_in_the_displayed_html_part_is_analysed", async () => {
    // multipart/alternative : un client mail affiche la dernière partie qu'il sait rendre, le HTML
    // (RFC 2046, 5.1.4). La partie texte brut ne dit rien du changement de RIB.
    await expectSameAsControl(
      [
        ...headers,
        "MIME-Version: 1.0",
        'Content-Type: multipart/alternative; boundary="b1"',
        "",
        "--b1",
        "Content-Type: text/plain; charset=utf-8",
        "",
        "Bonjour Sophie, voici la facture F-2026-121. Bonne journée, l'équipe Lumen",
        "--b1",
        "Content-Type: text/html; charset=utf-8",
        "",
        htmlOf(hijack.body),
        "--b1--",
      ].join("\n"),
    );
  });

  it("test_security_text_after_a_tag_named_like_style_is_analysed", async () => {
    // <stylebox> est un élément HTML ordinaire (inconnu) : un navigateur ou un client mail en
    // affiche le texte. Seuls <style> et <script> ont un contenu qui ne s'affiche pas.
    await expectSameAsControl(
      [
        ...headers,
        "Content-Type: text/html; charset=utf-8",
        "",
        `<stylebox>${htmlOf(hijack.body)}</stylebox>`,
      ].join("\n"),
    );
  });

  it("test_security_text_after_a_style_block_closed_with_a_space_is_analysed", async () => {
    // Un navigateur ferme <style> sur « </style » suivi d'une espace, de « / » ou de « > ».
    await expectSameAsControl(
      [
        ...headers,
        "Content-Type: text/html; charset=utf-8",
        "",
        `<style>p { margin: 0 }</style >${htmlOf(hijack.body)}`,
      ].join("\n"),
    );
  });

  it("test_security_last_part_without_closing_boundary_is_analysed", async () => {
    // Sans frontière finale « --b1-- », un client mail affiche quand même la dernière partie.
    await expectSameAsControl(
      [
        ...headers,
        'Content-Type: multipart/mixed; boundary="b1"',
        "",
        "--b1",
        "Content-Type: text/plain; charset=utf-8",
        "",
        "Bonjour Sophie,",
        "--b1",
        "Content-Type: text/plain; charset=utf-8",
        "",
        hijack.body,
      ].join("\n"),
    );
  });

  it("test_security_body_with_an_unknown_charset_is_analysed", async () => {
    // Un jeu de caractères que TextDecoder ne connaît pas : le corps doit être décodé quand même,
    // jamais analysé sous sa forme base64.
    await expectSameAsControl(
      [
        ...headers,
        "Content-Type: text/plain; charset=utf-8x",
        "Content-Transfer-Encoding: base64",
        "",
        btoa(String.fromCharCode(...new TextEncoder().encode(hijack.body))),
      ].join("\n"),
    );
  });
});
