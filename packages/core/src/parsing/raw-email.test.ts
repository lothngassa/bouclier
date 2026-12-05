import { describe, expect, it } from "vitest";
import {
  stripBlocks,
  decodeEncodedWords,
  looksLikeRawEmail,
  parseAuthenticationResults,
  parseRawEmail,
} from "./raw-email.ts";

const RAW = [
  "Return-Path: <bounce@mailer-x.net>",
  "Authentication-Results: mx.google.com;",
  "       spf=fail (google.com: domain of bounce@mailer-x.net does not designate) smtp.mailfrom=mailer-x.net;",
  "       dkim=none; dmarc=fail (p=REJECT) header.from=lumen-impression.fr",
  "From: =?UTF-8?B?U2VydmljZSBDb21wdGFiaWxpdMOp?= <compta@lumen-impression.fr>",
  "Reply-To: lumen.finance@gmail.com",
  "Subject: =?UTF-8?Q?Changement_de_coordonn=C3=A9es?=",
  "MIME-Version: 1.0",
  'Content-Type: multipart/alternative; boundary="b1"',
  "",
  "--b1",
  "Content-Type: text/plain; charset=utf-8",
  "Content-Transfer-Encoding: quoted-printable",
  "",
  "Nouvel IBAN : LT66 3999 0482 7193 6450, merci de r=C3=A9gler aujourd'hui.",
  "--b1",
  "Content-Type: text/html; charset=utf-8",
  "",
  "<p>ignored</p>",
  "--b1--",
].join("\r\n");

describe("parseRawEmail", () => {
  it("détecte un email brut", () => {
    expect(looksLikeRawEmail(RAW)).toBe(true);
    expect(looksLikeRawEmail("Bonjour, voici notre nouveau RIB.")).toBe(false);
  });

  it("extrait les en-têtes utiles et décode le texte", () => {
    const email = parseRawEmail(RAW);
    expect(email.from).toBe("Service Comptabilité <compta@lumen-impression.fr>");
    expect(email.replyTo).toBe("lumen.finance@gmail.com");
    expect(email.returnPath).toBe("bounce@mailer-x.net");
    expect(email.subject).toBe("Changement de coordonnées");
    expect(email.body).toContain("merci de régler aujourd'hui");
    expect(email.authenticationResults).toContain("dmarc=fail");
  });

  it("se rabat sur le HTML sans balises et décode le base64", () => {
    const html = [
      "From: a@b.fr",
      "Subject: x",
      "Content-Type: multipart/mixed; boundary=z",
      "",
      "--z",
      "Content-Type: text/html; charset=utf-8",
      "Content-Transfer-Encoding: base64",
      "",
      btoa("<p>Bonjour<br>RIB&nbsp;joint</p>"),
      "--z--",
    ].join("\n");
    expect(parseRawEmail(html).body).toBe("Bonjour\nRIB joint");
  });

  it("décode les entités HTML une seule fois, comme un client mail", () => {
    const email = "From: a@b.fr\nContent-Type: text/html\n\n<p>A &amp;lt; B &lt; C &amp; D</p>";
    expect(parseRawEmail(email).body).toBe("A &lt; B < C & D");
  });

  it("supporte un email sans corps", () => {
    expect(parseRawEmail("From: a@b.fr\nSubject: vide").body).toBe("");
  });
});

describe("parseAuthenticationResults", () => {
  it("lit spf, dkim et dmarc", () => {
    expect(parseAuthenticationResults("mx; spf=pass smtp.mailfrom=a.fr; dkim=pass; dmarc=pass")).toEqual({
      spf: "pass",
      dkim: "pass",
      dmarc: "pass",
    });
  });
  it("renvoie null sans résultat exploitable", () => {
    expect(parseAuthenticationResults(undefined)).toBeNull();
    expect(parseAuthenticationResults("mx.example.com; none")).toBeNull();
  });
});

describe("decodeEncodedWords", () => {
  it("laisse intact un texte simple ou un encodage inconnu", () => {
    expect(decodeEncodedWords("Facture 12")).toBe("Facture 12");
    expect(decodeEncodedWords("=?x-unknown?B?QUJD?=")).toBe("QUJD");
  });
});

describe("stripBlocks", () => {
  it("retire les blocs script et style, quelle que soit la casse", () => {
    expect(stripBlocks("a<SCRIPT>x()</script>b<style>p{}</STYLE>c")).toBe("abc");
  });

  it("reste linéaire sur un email piégé (pas de ReDoS)", () => {
    const hostile = "<script".repeat(40_000);
    const started = performance.now();
    expect(stripBlocks(hostile)).toBe("");
    expect(performance.now() - started).toBeLessThan(200);
  });
});
