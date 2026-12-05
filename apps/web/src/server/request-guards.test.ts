import { describe, expect, it } from "vitest";
import { MAX_ANALYSIS_BODY_BYTES, decodeSegment, isJsonContentType, readJsonBody } from "./request-guards.ts";

describe("segment d'URL", () => {
  it("décode un domaine encodé, et rend null pour un encodage invalide au lieu de lever", () => {
    expect(decodeSegment("lumen-impression.fr")).toBe("lumen-impression.fr");
    expect(decodeSegment("caf%C3%A9.fr")).toBe("café.fr");
    expect(decodeSegment("%")).toBeNull();
    expect(decodeSegment("%E0%A4%A")).toBeNull();
  });
});

const post = (body: BodyInit, headers: Record<string, string> = { "content-type": "application/json" }) =>
  new Request("http://localhost/api/v1/analyses", { method: "POST", body, headers });

/** Corps envoyé en flux, sans content-length : seule la lecture bornée peut l'arrêter. */
function streamed(chunkCount: number, chunkSize: number) {
  let sent = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent === chunkCount) return controller.close();
      sent++;
      controller.enqueue(new Uint8Array(chunkSize).fill(0x20));
    },
  });
  const req = new Request("http://localhost/api/v1/analyses", {
    method: "POST",
    body: stream,
    headers: { "content-type": "application/json" },
    duplex: "half",
  } as RequestInit);
  return { req, pulled: () => sent };
}

describe("type de contenu", () => {
  it("accepte application/json, avec ou sans charset", () => {
    expect(isJsonContentType("application/json")).toBe(true);
    expect(isJsonContentType("Application/JSON; charset=utf-8")).toBe(true);
  });

  it("refuse en 415 un formulaire, du texte brut ou un en-tête absent", async () => {
    for (const type of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data"]) {
      expect(await readJsonBody(post("{}", { "content-type": type }), 1000), type).toMatchObject({
        ok: false,
        status: 415,
      });
    }
    const bare = new Request("http://localhost/", { method: "POST" });
    expect(await readJsonBody(bare, 1000)).toMatchObject({ status: 415 });
  });
});

describe("taille du corps", () => {
  it("lit un corps JSON sous la limite", async () => {
    expect(await readJsonBody(post('{"iban":"FR76"}'), 1000)).toEqual({ ok: true, value: { iban: "FR76" } });
  });

  it("refuse en 413 un content-length déclaré trop grand, sans lire le corps", async () => {
    const req = post("{}", { "content-type": "application/json", "content-length": "5000000" });
    expect(await readJsonBody(req, MAX_ANALYSIS_BODY_BYTES)).toMatchObject({ status: 413 });
  });

  it("arrête la lecture d'un flux sans content-length dès que la limite est franchie", async () => {
    const { req, pulled } = streamed(1000, 1024);
    const result = await readJsonBody(req, 10 * 1024);
    expect(result).toMatchObject({ status: 413 });
    // Onze morceaux lus au plus, loin des mille envoyés.
    expect(pulled()).toBeLessThan(15);
  });

  it("annonce la limite en mégaoctets", async () => {
    const req = post("{}", { "content-type": "application/json", "content-length": "9000000" });
    expect(await readJsonBody(req, MAX_ANALYSIS_BODY_BYTES)).toMatchObject({
      detail: "Le corps ne doit pas dépasser 4,5 Mo.",
    });
  });
});

describe("contenu illisible", () => {
  it("refuse en 400 un JSON invalide ou un UTF-8 corrompu", async () => {
    expect(await readJsonBody(post("{pas du json"), 1000)).toMatchObject({ status: 400 });
    expect(await readJsonBody(post(new Uint8Array([0x22, 0xff, 0xfe, 0x22])), 1000)).toMatchObject({
      status: 400,
    });
  });
});
