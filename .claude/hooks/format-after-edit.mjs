#!/usr/bin/env node
/**
 * Hook PostToolUse « format après édition » (Edit, Write, MultiEdit). Logique : lib/format.mjs.
 * Échec ouvert : l'édition est déjà faite, un souci de format est seulement signalé.
 */
try {
  const { PROJECT_ROOT, readPayload } = await import("./lib/hook-io.mjs");
  const { formatEditedFile, postToolUseOutput } = await import("./lib/format.mjs");
  // La configuration Prettier (plugin Tailwind, feuille de style) se résout depuis la racine.
  process.chdir(PROJECT_ROOT);
  const output = postToolUseOutput(await formatEditedFile(readPayload()));
  if (output) process.stdout.write(JSON.stringify(output));
} catch (error) {
  process.stderr.write(`[Bouclier] Format après édition indisponible : ${String(error)}\n`);
}
