/**
 * Entrées, sorties et chemins communs aux hooks Claude Code de Bouclier.
 *
 * Un hook reçoit sur son entrée standard le JSON de l'outil que Claude va utiliser (PreToolUse)
 * ou vient d'utiliser (PostToolUse). Les garde-fous répondent « deny » (refus, raison montrée à
 * Claude) ou « ask » (Loth valide d'un clic), jamais « allow » : ils ne peuvent que durcir les
 * règles de permission, jamais les assouplir.
 */
import { readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Racine du dépôt : ce fichier est dans .claude/hooks/lib/. */
export const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export const WINDOWS = process.platform === "win32";

/** Préfixe des raisons, pour que Loth reconnaisse un refus du projet. */
const TAG = "[Bouclier]";

/** Décision d'un garde-fou : refus et demandes s'accumulent, le refus l'emporte. */
export class Decision {
  /** @type {{ level: "deny" | "ask", reason: string }[]} */
  entries = [];

  /** @param {string} reason */
  deny(reason) {
    this.entries.push({ level: "deny", reason });
  }

  /** @param {string} reason */
  ask(reason) {
    this.entries.push({ level: "ask", reason });
  }

  /** @returns {"deny" | "ask" | null} */
  get level() {
    if (this.entries.some((e) => e.level === "deny")) return "deny";
    return this.entries.length ? "ask" : null;
  }

  /** Raisons du niveau retenu, sans doublon. */
  get reasons() {
    const level = this.level;
    return [...new Set(this.entries.filter((e) => e.level === level).map((e) => e.reason))];
  }
}

/** Réponse PreToolUse au format attendu par Claude Code, ou null pour laisser faire. */
export function preToolUseOutput(/** @type {Decision} */ decision) {
  const level = decision.level;
  if (!level) return null;
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: level,
      permissionDecisionReason: `${TAG} ${decision.reasons.join(" | ")}`,
    },
  };
}

/** Lit le JSON reçu sur l'entrée standard (objet vide si rien n'arrive). */
export function readPayload() {
  const raw = readFileSync(0, "utf8");
  return raw.trim() ? JSON.parse(raw) : {};
}

/**
 * Point d'entrée d'un garde-fou PreToolUse. Échec fermé : une erreur interne refuse l'action,
 * car un garde-fou en panne ne doit jamais laisser passer ce qu'il devait arrêter.
 */
export function runPreToolUse(/** @type {(payload: any) => Decision} */ decide) {
  let decision;
  try {
    decision = decide(readPayload());
  } catch (error) {
    decision = new Decision();
    decision.deny(
      `Erreur interne du garde-fou (${String(error)}). Action refusée par prudence : prévenir Loth.`,
    );
  }
  const output = preToolUseOutput(decision);
  if (output) process.stdout.write(JSON.stringify(output));
}

/** Chemin écrit avec des barres obliques, quelle que soit la plateforme. */
export const toPosix = (/** @type {string} */ p) => p.replaceAll("\\", "/");

/** Nom du fichier, dernier segment d'un chemin Windows ou POSIX. */
export const baseName = (/** @type {string} */ p) => toPosix(p).replace(/\/+$/, "").split("/").pop() ?? "";

/** Convertit un chemin Git Bash (/c/dev/...) en chemin Windows (c:/dev/...). */
function fromGitBash(/** @type {string} */ p) {
  return WINDOWS && /^\/[a-zA-Z]\//.test(p) ? `${p[1]}:${p.slice(2)}` : p;
}

/**
 * Chemin relatif à la racine du dépôt, en barres obliques ; null si le fichier est hors du dépôt.
 * @param {string} filePath chemin absolu ou relatif à cwd
 * @param {string} [cwd] dossier de travail de la session
 * @param {string} [root] racine du dépôt
 */
export function projectRelative(filePath, cwd = PROJECT_ROOT, root = PROJECT_ROOT) {
  if (!filePath) return null;
  const p = fromGitBash(filePath);
  const absolute = isAbsolute(p) ? resolve(p) : resolve(fromGitBash(cwd), p);
  const rel = relative(root, absolute);
  if (rel === "") return "";
  if (rel.startsWith("..") || isAbsolute(rel)) return null;
  return toPosix(rel);
}

/**
 * Motif de type glob vers expression régulière : `**` traverse les dossiers, `*` et `?` non.
 * Sensible à la casse sauf sous Windows, comme le système de fichiers.
 * @param {string} glob
 */
export function globToRegExp(glob) {
  let source = "";
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i];
    if (char === "*" && glob[i + 1] === "*") {
      const slash = glob[i + 2] === "/";
      source += slash ? "(?:.*/)?" : ".*";
      i += slash ? 2 : 1;
    } else if (char === "*") source += "[^/]*";
    else if (char === "?") source += "[^/]";
    else source += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${source}$`, WINDOWS ? "i" : "");
}

/** Vrai si le chemin relatif correspond à l'un des motifs. */
export function matchesAny(/** @type {string} */ rel, /** @type {readonly string[]} */ globs) {
  return globs.some((glob) => globToRegExp(glob).test(rel));
}
