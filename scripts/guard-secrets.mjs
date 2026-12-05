#!/usr/bin/env node
/**
 * Garde-fou pre-commit : refuse tout fichier indexé qui ressemble à un secret.
 * Usage : node scripts/guard-secrets.mjs <fichiers...>  (appelé par lefthook)
 */
import { readFileSync, statSync } from "node:fs";
import { basename } from "node:path";

const FORBIDDEN_NAMES = [/^\.env(?!\.example$)/, /\.pem$/, /^id_(rsa|ed25519)$/, /credentials\.json$/];
const SECRET_PATTERNS = [
  ["clé API Anthropic", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["clé AWS", /AKIA[0-9A-Z]{16}/],
  ["clé privée", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["jeton GitHub", /gh[pousr]_[A-Za-z0-9]{30,}/],
  ["jeton Vercel", /vercel_[A-Za-z0-9]{20,}/i],
];

const problems = [];
for (const file of process.argv.slice(2)) {
  const name = basename(file);
  if (FORBIDDEN_NAMES.some((re) => re.test(name))) {
    problems.push(`${file} : ce type de fichier ne doit jamais être commité`);
    continue;
  }
  let content;
  try {
    if (statSync(file).size > 2_000_000) continue;
    content = readFileSync(file, "utf8");
  } catch {
    continue; // fichier supprimé
  }
  for (const [label, re] of SECRET_PATTERNS) {
    if (re.test(content)) problems.push(`${file} : ${label} détecté(e)`);
  }
}

if (problems.length) {
  console.error("Commit refusé, secret potentiel :\n" + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}
