/**
 * Ce que les garde-fous protègent : fichiers de secrets, contenus qui ressemblent à une clé,
 * fichiers générés et fichiers qui portent un contrôle qualité ou sécurité.
 *
 * Les secrets reprennent la liste de scripts/guard-secrets.mjs (crochet pre-commit), élargie :
 * le crochet empêche un secret d'entrer dans l'historique, ces hooks empêchent Claude de le lire.
 */
import { baseName, matchesAny, toPosix } from "./hook-io.mjs";

/** Noms de fichiers qui contiennent des secrets. `.env.example` reste lisible : il n'en contient pas. */
const SECRET_FILE_NAMES = [
  /^\.env(\..+)?$/i,
  /\.(pem|key|p12|pfx)$/i,
  /^id_(rsa|dsa|ecdsa|ed25519)$/i,
  /credentials.*\.json$/i,
  /^\.git-credentials$/i,
  /^_?\.?netrc$/i,
];
const SECRET_FILE_EXCEPTIONS = [/^\.env\.example$/i];

/** Vrai si le chemin désigne un fichier de secrets, où qu'il soit (dans le dépôt ou ailleurs). */
export function isSecretPath(/** @type {string} */ path) {
  const posix = toPosix(path);
  // .vercel/ garde l'identifiant du projet et, après `vercel pull`, les variables de production.
  if (/(^|\/)\.vercel(\/|$)/i.test(posix)) return true;
  // Jeton de la CLI GitHub quand il n'est pas dans le trousseau du système.
  if (/(^|\/)gh\/hosts\.ya?ml$/i.test(posix)) return true;
  const name = baseName(posix);
  if (SECRET_FILE_EXCEPTIONS.some((re) => re.test(name))) return false;
  return SECRET_FILE_NAMES.some((re) => re.test(name));
}

/** Formats de clés reconnus sans ambiguïté (mêmes familles que scripts/guard-secrets.mjs). */
export const SECRET_PATTERNS = /** @type {const} */ ([
  ["clé API Anthropic", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["clé AWS", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["clé privée", /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/],
  ["jeton GitHub", /\bgh[pousr]_[A-Za-z0-9]{30,}/],
  ["jeton GitHub", /\bgithub_pat_[A-Za-z0-9_]{40,}/],
  ["jeton Vercel", /\bvercel_[A-Za-z0-9]{20,}/i],
]);

/** Libellés des secrets trouvés dans un texte, sans doublon. */
export function findSecrets(/** @type {string} */ text) {
  return [...new Set(SECRET_PATTERNS.filter(([, re]) => re.test(text)).map(([label]) => label))];
}

/**
 * Fichiers produits par un outil : les modifier à la main est toujours une erreur.
 * Le lockfile se régénère avec `pnpm install` (règle 15 du plan des sessions parallèles).
 */
export const GENERATED = [
  "pnpm-lock.yaml",
  "**/next-env.d.ts",
  "**/node_modules/**",
  "**/.next/**",
  "**/.turbo/**",
  "**/coverage/**",
  "**/dist/**",
  ".git/**",
];

/**
 * Fichiers qui portent un contrôle (format, lint, types, tests, secrets, CI, en-têtes de
 * sécurité) ou qui sont partagés entre toutes les sessions. Les modifier reste possible, mais
 * Loth valide d'un clic : affaiblir un garde-fou ne doit jamais passer inaperçu.
 */
export const GUARDED = [
  "CLAUDE.md",
  ".claude/settings.json",
  ".claude/settings.local.json",
  ".claude/hooks/**",
  "lefthook.yml",
  "commitlint.config.mjs",
  "scripts/guard-secrets.mjs",
  "scripts/commitlint-edit.mjs",
  ".github/**",
  ".gitignore",
  ".gitattributes",
  ".prettierignore",
  ".prettierrc.json",
  "vitest.config.ts",
  "**/eslint.config.mjs",
  "**/tsconfig*.json",
  "turbo.json",
  "pnpm-workspace.yaml",
  "**/package.json",
  "apps/web/next.config.ts",
];

/** Niveau de protection d'un chemin relatif au dépôt. */
export function protectionOf(/** @type {string | null} */ rel) {
  if (rel === null || rel === "") return null;
  if (matchesAny(rel, GENERATED)) return "generated";
  if (matchesAny(rel, GUARDED)) return "guarded";
  return null;
}
