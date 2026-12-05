/**
 * Garde-fou « fichiers protégés » (PreToolUse sur Read, Grep, Edit, Write, MultiEdit, NotebookEdit).
 *
 * - Fichier de secrets : refus, en lecture comme en écriture.
 * - Clé ou jeton dans le texte écrit : refus.
 * - Fichier généré (lockfile, build, node_modules) : refus en écriture.
 * - Fichier garde-fou (CI, crochets, configs de qualité, CSP) : Loth valide d'un clic.
 */
import { Decision, PROJECT_ROOT, projectRelative } from "./hook-io.mjs";
import { findSecrets, isSecretPath, protectionOf } from "./paths.mjs";

const WRITE_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const READ_TOOLS = new Set(["Read", "Grep", "NotebookRead"]);

/** Texte qu'un outil d'écriture s'apprête à mettre dans le fichier. */
function writtenText(/** @type {string} */ tool, /** @type {any} */ input) {
  if (tool === "Write") return String(input.content ?? "");
  if (tool === "Edit") return String(input.new_string ?? "");
  if (tool === "MultiEdit")
    return (input.edits ?? []).map((/** @type {any} */ e) => e.new_string ?? "").join("\n");
  if (tool === "NotebookEdit") return String(input.new_source ?? "");
  return "";
}

/**
 * @param {{ tool_name?: string, tool_input?: any, cwd?: string }} payload
 * @param {string} [root] racine du dépôt (les tests en fournissent une autre)
 */
export function decideFile(payload, root = PROJECT_ROOT) {
  const decision = new Decision();
  const tool = payload.tool_name ?? "";
  const input = payload.tool_input ?? {};
  if (!WRITE_TOOLS.has(tool) && !READ_TOOLS.has(tool)) return decision;

  const path = String(input.file_path ?? input.notebook_path ?? input.path ?? "");
  if (path && isSecretPath(path)) {
    decision.deny(
      `« ${path} » contient des secrets : Claude ne le lit ni ne l'écrit. Si une valeur manque, demander à Loth.`,
    );
  }
  // Grep sur un dossier avec un filtre qui vise des fichiers de secrets (.env*, *.pem...).
  const glob = String(input.glob ?? "");
  const globTargetsSecrets = ["", "x"].some((fill) => isSecretPath(glob.replace(/\*+/g, fill)));
  if (tool === "Grep" && glob && globTargetsSecrets) {
    decision.deny(`Le filtre « ${glob} » vise des fichiers de secrets : recherche refusée.`);
  }
  if (!WRITE_TOOLS.has(tool)) return decision;

  const secrets = findSecrets(writtenText(tool, input));
  if (secrets.length) {
    decision.deny(
      `Le texte à écrire contient un secret (${secrets.join(", ")}). Une clé ne va jamais dans un fichier du dépôt : elle vit dans les variables d'environnement (Vercel).`,
    );
  }

  const rel = projectRelative(path, payload.cwd ?? root, root);
  const protection = protectionOf(rel);
  if (protection === "generated") {
    decision.deny(
      `« ${rel} » est produit par un outil (pnpm install, build, tests) : il ne se modifie pas à la main. Relancer l'outil qui le génère.`,
    );
  } else if (protection === "guarded") {
    decision.ask(
      `« ${rel} » porte un contrôle qualité ou sécurité, ou il est partagé entre sessions : Loth valide la modification.`,
    );
  }
  return decision;
}
