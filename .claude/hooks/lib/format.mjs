/**
 * Format après édition (PostToolUse sur Edit, Write, MultiEdit).
 *
 * Passe Prettier, avec la configuration du dépôt, sur le fichier que Claude vient d'écrire. Le
 * crochet pre-commit vérifie déjà le format ; ce hook évite d'arriver au commit avec un fichier
 * à reprendre. Échec ouvert : une erreur de Prettier n'annule jamais l'édition, elle est
 * signalée à Claude.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { PROJECT_ROOT, projectRelative } from "./hook-io.mjs";

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit"]);

/**
 * @typedef {{ status: "formatted" | "unchanged" | "skipped" | "error", file?: string, message?: string }} FormatResult
 * @param {{ tool_name?: string, tool_input?: any, cwd?: string }} payload
 * @param {string} [root] racine du dépôt
 * @returns {Promise<FormatResult>}
 */
export async function formatEditedFile(payload, root = PROJECT_ROOT) {
  if (!EDIT_TOOLS.has(payload.tool_name ?? "")) return { status: "skipped" };
  const filePath = String(payload.tool_input?.file_path ?? "");
  const rel = projectRelative(filePath, payload.cwd ?? root, root);
  if (!rel || rel.split("/").includes("node_modules")) return { status: "skipped", file: filePath };
  const absolute = isAbsolute(filePath) ? filePath : resolve(payload.cwd ?? root, filePath);

  try {
    const prettier = await import("prettier");
    // Mêmes fichiers ignorés que `pnpm format:check` : .gitignore et .prettierignore.
    const info = await prettier.getFileInfo(absolute, {
      ignorePath: [join(root, ".gitignore"), join(root, ".prettierignore")],
      resolveConfig: true,
    });
    if (info.ignored || !info.inferredParser) return { status: "skipped", file: rel };

    const options = await prettier.resolveConfig(absolute, { editorconfig: true });
    const source = readFileSync(absolute, "utf8");
    const output = await prettier.format(source, { ...options, filepath: absolute });
    if (output === source) return { status: "unchanged", file: rel };
    writeFileSync(absolute, output);
    return { status: "formatted", file: rel };
  } catch (error) {
    const message = String(error instanceof Error ? error.message : error).split("\n")[0] ?? "";
    return { status: "error", file: rel, message };
  }
}

/** Ce que Claude lit après l'édition, ou null s'il n'y a rien à dire. */
export function postToolUseOutput(/** @type {FormatResult} */ result) {
  let context = null;
  if (result.status === "formatted") {
    context = `Prettier a reformaté ${result.file} : relire le fichier avant de le modifier à nouveau.`;
  } else if (result.status === "error") {
    context = `Prettier n'a pas pu formater ${result.file} (${result.message}). Le fichier est peut-être syntaxiquement invalide : vérifier.`;
  }
  return context
    ? { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: context } }
    : null;
}
