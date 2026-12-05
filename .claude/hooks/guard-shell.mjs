#!/usr/bin/env node
/**
 * Hook PreToolUse « garde-fou shell » (Bash, PowerShell). Règles : lib/shell-rules.mjs.
 * Échec fermé : si le garde-fou ne peut pas se charger, l'action est bloquée (code 2).
 */
try {
  const { runPreToolUse } = await import("./lib/hook-io.mjs");
  const { decideShell } = await import("./lib/shell-rules.mjs");
  runPreToolUse(decideShell);
} catch (error) {
  process.stderr.write(`[Bouclier] Garde-fou shell en panne, action refusée : ${String(error)}\n`);
  process.exit(2);
}
