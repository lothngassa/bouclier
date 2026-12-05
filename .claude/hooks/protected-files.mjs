#!/usr/bin/env node
/**
 * Hook PreToolUse « fichiers protégés » (Read, Grep, Edit, Write, MultiEdit, NotebookEdit).
 * Règles : lib/file-rules.mjs et lib/paths.mjs.
 * Échec fermé : si le garde-fou ne peut pas se charger, l'action est bloquée (code 2).
 */
try {
  const { runPreToolUse } = await import("./lib/hook-io.mjs");
  const { decideFile } = await import("./lib/file-rules.mjs");
  runPreToolUse(decideFile);
} catch (error) {
  process.stderr.write(
    `[Bouclier] Garde-fou des fichiers protégés en panne, action refusée : ${String(error)}\n`,
  );
  process.exit(2);
}
