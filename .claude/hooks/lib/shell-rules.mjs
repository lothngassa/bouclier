/**
 * Garde-fou shell (PreToolUse sur Bash et PowerShell).
 *
 * Refuse ce qui contourne un contrôle ou fuit un secret : `--no-verify`, crochets désactivés,
 * push forcé ou direct sur main, fusion de PR par une session, mention de Claude dans
 * l'historique, identité git modifiée, lecture d'un fichier de secrets ou d'une variable
 * d'environnement sensible. Demande l'accord de Loth pour ce qui efface du travail ou réécrit
 * une branche publiée (`--force-with-lease`, `reset --hard`, `clean -f`...).
 *
 * Limite assumée : c'est une lecture statique de la ligne de commande. Un script qui lit un
 * secret de lui-même n'est pas vu ; les règles de permission et le crochet pre-commit restent
 * les autres couches de défense.
 */
import { Decision, PROJECT_ROOT, baseName, projectRelative } from "./hook-io.mjs";
import { findSecrets, isSecretPath, protectionOf } from "./paths.mjs";

const SHELL_TOOLS = new Set(["Bash", "PowerShell"]);

/** @typedef {{ text: string, quoted: boolean, op: boolean }} Word */

// ---------------------------------------------------------------------------------------------
// Lecture de la ligne de commande
// ---------------------------------------------------------------------------------------------

/**
 * Remplace le corps des heredocs (bash) et des here-strings (PowerShell) par un mot neutre :
 * c'est du texte (souvent un message de commit), pas des options ni des fichiers. Lecture ligne
 * par ligne, en temps linéaire : aucune expression qui reviendrait en arrière sur toute la commande.
 */
export function maskDocuments(/** @type {string} */ command) {
  /** @type {string[]} */ const out = [];
  /** @type {{ heredoc: string } | { quote: string } | null} */ let open = null;
  for (const line of command.split("\n")) {
    if (open && "heredoc" in open) {
      if (line.replace(/^\t+/, "").replace(/\r$/, "") === open.heredoc) open = null;
      continue;
    }
    if (open) {
      if (line.startsWith(`${open.quote}@`)) {
        out[out.length - 1] += line.slice(2);
        open = null;
      }
      continue;
    }
    const heredoc = HEREDOC.exec(line);
    const hereString = HERE_STRING.exec(line);
    if (heredoc) {
      out.push(line.replace(HEREDOC, "<<TEXTE"));
      open = { heredoc: /** @type {string} */ (heredoc[2]) };
    } else if (hereString) {
      out.push(`${line.slice(0, hereString.index)}"TEXTE"`);
      open = { quote: /** @type {string} */ (hereString[1]) };
    } else out.push(line);
  }
  return out.join("\n");
}
/** `<<EOF`, `<<'EOF'`, `<<-EOF`, mais pas la here-string `<<<` de bash. */
const HEREDOC = /(?<!<)<<(?!<)-?[ \t]*(['"]?)([A-Za-z_]\w*)\1/;
/** `@'` ou `@"` en fin de ligne : début d'une here-string PowerShell. */
const HERE_STRING = /@(['"])[ \t]*\r?$/;

/**
 * Découpe une ligne de commande en commandes simples (séparées par &&, ||, ;, |, parenthèses,
 * accolades ou retours à la ligne), chacune en mots. Les guillemets sont respectés ; les
 * barres obliques inverses restent littérales (chemins Windows).
 * @returns {Word[][]}
 */
export function parseCommand(/** @type {string} */ command) {
  /** @type {Word[][]} */ const segments = [];
  /** @type {Word[]} */ let words = [];
  let text = "";
  let quoted = false;
  let started = false;
  /** @type {string | null} */ let quote = null;

  const endWord = () => {
    if (started) words.push({ text, quoted, op: false });
    text = "";
    quoted = false;
    started = false;
  };
  const endSegment = () => {
    endWord();
    if (words.length) segments.push(words);
    words = [];
  };

  for (let i = 0; i < command.length; i += 1) {
    const char = command[i];
    const next = command[i + 1];
    if (quote) {
      if (char === quote) quote = null;
      else if (quote === '"' && (char === "\\" || char === "`") && (next === '"' || next === char)) {
        text += next;
        i += 1;
      } else text += char;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      // Seul un mot qui commence par un guillemet est du texte : --author="X" reste une option.
      if (!started) quoted = true;
      started = true;
    } else if ((char === "\\" || char === "`") && (next === "\n" || next === "\r")) {
      endWord(); // continuation de ligne
      i += next === "\r" && command[i + 2] === "\n" ? 2 : 1;
    } else if (/\s/.test(char) && char !== "\n") {
      endWord();
    } else if (
      char === "\n" ||
      char === ";" ||
      char === "(" ||
      char === ")" ||
      char === "{" ||
      char === "}"
    ) {
      endSegment();
    } else if ((char === "&" || char === "|") && next === char) {
      endSegment();
      i += 1;
    } else if (char === "|") {
      endSegment();
    } else if (char === ">" || char === "<") {
      endWord();
      const op = next === char ? char + char : char;
      words.push({ text: op, quoted: false, op: true });
      i += op.length - 1;
    } else {
      text += char;
      started = true;
    }
  }
  endSegment();
  return segments;
}

/** Nom du programme sans chemin ni extension, en minuscules. */
const programName = (/** @type {string} */ word) =>
  baseName(word)
    .toLowerCase()
    .replace(/\.(exe|cmd|bat|ps1)$/, "");

const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const PASS_THROUGH = new Set(["sudo", "command", "exec", "time", "nohup", "&", "call", "npx", "bunx"]);
const PACKAGE_RUNNERS = new Set(["pnpm", "npm", "yarn"]);

/**
 * Programme réellement lancé par une commande simple, en sautant les affectations de variables
 * et les lanceurs (`env X=1`, `pnpm exec`, `npx`, `&` de PowerShell...).
 * @param {Word[]} words
 */
export function resolveProgram(words) {
  let i = 0;
  while (i < words.length) {
    const word = /** @type {Word} */ (words[i]);
    if (!word.quoted && ASSIGNMENT.test(word.text)) {
      i += 1;
      continue;
    }
    const name = programName(word.text);
    const rest = words.slice(i + 1);
    if (name === "env" && rest.some((w) => !w.text.startsWith("-"))) {
      i += 1;
      while (i < words.length && /** @type {Word} */ (words[i]).text.startsWith("-")) i += 1;
      continue;
    }
    if (PASS_THROUGH.has(name)) {
      i += 1;
      while (i < words.length && /** @type {Word} */ (words[i]).text.startsWith("-")) i += 1;
      continue;
    }
    if (PACKAGE_RUNNERS.has(name) && ["exec", "dlx", "x"].includes(rest[0]?.text ?? "")) {
      i += 2;
      continue;
    }
    return { program: name, args: rest };
  }
  return { program: "", args: /** @type {Word[]} */ ([]) };
}

/** Mots qui ne sont ni des options ni des opérateurs. */
const positional = (/** @type {Word[]} */ args) =>
  args.filter((w) => !w.op && (w.quoted || !w.text.startsWith("-")));
/** Options (non citées), telles qu'écrites : `-s` et `-S` n'ont pas le même sens. */
const flagsOf = (/** @type {Word[]} */ args) =>
  args.filter((w) => !w.quoted && !w.op && w.text.startsWith("-")).map((w) => w.text);
/** Vrai si une option courte groupée (-fu, -anm...) contient la lettre, avant toute option à valeur. */
function hasShortFlag(/** @type {string[]} */ flags, /** @type {string} */ letter, valueLetters = "") {
  return flags.some((flag) => {
    if (!/^-[a-zA-Z]+$/.test(flag)) return false;
    for (const char of flag.slice(1)) {
      if (char === letter) return true;
      if (valueLetters.includes(char)) return false;
    }
    return false;
  });
}

// ---------------------------------------------------------------------------------------------
// Règles
// ---------------------------------------------------------------------------------------------

const GIT_GLOBALS_WITH_VALUE = new Set([
  "-c",
  "-C",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--exec-path",
]);

/** Découpe `git [options globales] <sous-commande> <arguments>`. */
function gitParts(/** @type {Word[]} */ args) {
  /** @type {string[]} */ const configs = [];
  let i = 0;
  while (i < args.length) {
    const text = /** @type {Word} */ (args[i]).text;
    if (GIT_GLOBALS_WITH_VALUE.has(text)) {
      if (text === "-c") configs.push((args[i + 1]?.text ?? "").toLowerCase());
      i += 2;
    } else if (text.startsWith("-")) i += 1;
    else break;
  }
  return { configs, sub: (args[i]?.text ?? "").toLowerCase(), rest: args.slice(i + 1) };
}

const PROTECTED_BRANCHES = new Set(["main", "master"]);
/** Options de `git push` suivies d'une valeur. */
const PUSH_OPTIONS_WITH_VALUE = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec"]);

/** Contrôles propres à `git push`. */
function checkPush(/** @type {Word[]} */ rest, /** @type {Decision} */ d) {
  const flags = flagsOf(rest);
  if (flags.some((f) => f === "--force" || f === "--mirror" || f === "--delete" || f === "--prune")) {
    d.deny("Push forcé, miroir ou suppression de branche : interdit. Une branche publiée ne se réécrit pas.");
  }
  if (hasShortFlag(flags, "f", "o") || hasShortFlag(flags, "d", "o")) {
    d.deny("`git push -f` ou `-d` : interdit. Une branche publiée ne se réécrit pas.");
  }
  if (flags.some((f) => f.startsWith("--force-with-lease") || f.startsWith("--force-if-includes"))) {
    d.ask(
      "`git push --force-with-lease` réécrit une branche publiée : autorisé seulement sur sa propre branche de PR, après un rebase sur main, avec l'accord de Loth (règle 13 du plan).",
    );
  }
  /** @type {string[]} */ const refs = [];
  for (let i = 0; i < rest.length; i += 1) {
    const word = /** @type {Word} */ (rest[i]);
    if (word.op) break;
    if (!word.quoted && PUSH_OPTIONS_WITH_VALUE.has(word.text)) i += 1;
    else if (word.quoted || !word.text.startsWith("-")) refs.push(word.text);
  }
  for (const ref of refs.slice(1)) {
    if (ref.startsWith("+")) d.deny(`Refspec forcée « ${ref} » : interdit.`);
    if (ref.startsWith(":")) d.deny(`Refspec « ${ref} » : supprime une branche distante, interdit.`);
    const target = (ref.includes(":") ? ref.slice(ref.lastIndexOf(":") + 1) : ref)
      .replace(/^\+/, "")
      .replace(/^refs\/heads\//, "");
    if (PROTECTED_BRANCHES.has(target.toLowerCase())) {
      d.deny("Push direct sur main : interdit. Tout passe par une branche et une PR, fusionnée par Loth.");
    }
  }
}

/** Contrôles propres à git, sous-commande par sous-commande. */
function checkGit(/** @type {Word[]} */ args, /** @type {Decision} */ d) {
  const { configs, sub, rest } = gitParts(args);
  const flags = flagsOf(rest);
  if (configs.some((c) => c.startsWith("core.hookspath"))) {
    d.deny("Redéfinir core.hooksPath désactive les crochets lefthook : interdit.");
  }
  if (configs.some((c) => c.startsWith("user.name") || c.startsWith("user.email"))) {
    d.deny("L'identité git ne se change pas : l'unique auteur est Loth Ngassa.");
  }
  if (flags.includes("--no-verify")) {
    d.deny(
      "`--no-verify` contourne les crochets (format, secrets, commitlint, tests) : interdit. Corriger la cause.",
    );
  }

  if (sub === "commit") {
    if (hasShortFlag(flags, "n", "mFCctSu")) {
      d.deny("`git commit -n` contourne les crochets (format, secrets, commitlint) : interdit.");
    }
    if (flags.some((f) => f === "--author" || f.startsWith("--author="))) {
      d.deny("`--author` est interdit : l'unique auteur est Loth Ngassa.");
    }
  } else if (sub === "push") {
    checkPush(rest, d);
  } else if (sub === "config") {
    const [key, value] = positional(rest).map((w) => w.text.toLowerCase());
    const writes = value !== undefined || flags.some((f) => f.startsWith("--unset"));
    if (key === "core.hookspath" && writes) {
      d.deny("Redéfinir core.hooksPath désactive les crochets lefthook : interdit.");
    }
    if ((key === "user.name" || key === "user.email") && writes) {
      d.deny("L'identité git ne se change pas : l'unique auteur est Loth Ngassa.");
    }
  } else if (sub === "filter-branch" || sub === "filter-repo") {
    d.deny("Réécriture de l'historique : interdit.");
  } else if (sub === "reset" && flags.some((f) => ["--hard", "--merge", "--keep"].includes(f))) {
    d.ask("`git reset --hard` efface le travail non commité : Loth valide.");
  } else if (sub === "clean" && (flags.includes("--force") || hasShortFlag(flags, "f", "e"))) {
    d.ask("`git clean -f` supprime des fichiers non suivis : Loth valide.");
  } else if (
    sub === "checkout" &&
    rest.some((w) => !w.quoted && ["--", ".", "-f", "--force"].includes(w.text))
  ) {
    d.ask("Cette forme de `git checkout` écrase des modifications non commitées : Loth valide.");
  } else if (
    sub === "restore" &&
    (!flags.some((f) => f === "--staged" || hasShortFlag([f], "S")) ||
      flags.some((f) => f === "--worktree" || hasShortFlag([f], "W")))
  ) {
    d.ask("`git restore` écrase des modifications non commitées : Loth valide.");
  } else if (sub === "stash" && ["drop", "clear"].includes(rest[0]?.text ?? "")) {
    d.ask("`git stash drop` ou `clear` supprime du travail mis de côté : Loth valide.");
  } else if (sub === "branch" && hasShortFlag(flags, "D")) {
    d.ask("`git branch -D` supprime une branche sans vérifier qu'elle est fusionnée : Loth valide.");
  } else if (
    sub === "worktree" &&
    rest[0]?.text === "remove" &&
    (flags.includes("--force") || flags.includes("-f"))
  ) {
    d.ask("`git worktree remove --force` jette les modifications du worktree : Loth valide.");
  } else if (sub === "credential") {
    d.deny("`git credential` afficherait un identifiant : interdit.");
  }
  return sub;
}

/** Contrôles propres à la CLI GitHub. */
function checkGh(/** @type {Word[]} */ args, /** @type {Decision} */ d) {
  const [group, action] = positional(args).map((w) => w.text.toLowerCase());
  const flags = flagsOf(args);
  if (group === "pr" && action === "merge") {
    d.deny("Une session ne fusionne jamais une PR : Loth fusionne (rebase), règle 14 du plan.");
  }
  if (group === "api" && args.some((w) => /\/pulls\/\d+\/merge\b/.test(w.text))) {
    d.deny("Fusion de PR par l'API : interdit, Loth fusionne.");
  }
  if (group === "auth" && (action === "token" || flags.includes("--show-token") || flags.includes("-t"))) {
    d.deny("Cette commande afficherait le jeton GitHub : interdit.");
  }
  if (group === "repo" && action === "delete") d.deny("Suppression du dépôt : interdit.");
  if (group === "repo" && (action === "edit" || action === "rename" || action === "archive")) {
    d.ask("Modification des réglages du dépôt GitHub : Loth valide.");
  }
}

/** Fichiers qu'une commande simple écrit ou supprime. */
function writeTargets(/** @type {string} */ program, /** @type {Word[]} */ args) {
  /** @type {{ path: string, deletes: boolean }[]} */ const targets = [];
  args.forEach((word, i) => {
    const next = args[i + 1];
    if (word.op && word.text.startsWith(">") && next && !next.op) {
      if (!/^(&\d*|\/dev\/null|\$null|nul)$/i.test(next.text))
        targets.push({ path: next.text, deletes: false });
    }
  });
  const plain = positional(args).map((w) => w.text);
  const flags = flagsOf(args);
  const add = (/** @type {string[]} */ paths, deletes = false) =>
    paths.forEach((path) => targets.push({ path, deletes }));

  if (program === "tee") add(plain);
  else if (
    (program === "sed" || program === "perl") &&
    (hasShortFlag(flags, "i") || flags.some((f) => /^-i\.|^--in-place/.test(f)))
  ) {
    add(plain.slice(-1));
  } else if (["cp", "copy", "copy-item", "cpi"].includes(program)) add(plain.slice(-1));
  else if (["mv", "move", "move-item", "mi"].includes(program)) add(plain, true);
  else if (
    ["rm", "del", "erase", "rmdir", "rd", "remove-item", "ri", "unlink", "truncate"].includes(program)
  ) {
    add(plain, true);
  } else if (
    ["set-content", "sc", "add-content", "ac", "out-file", "new-item", "ni", "clear-content", "clc"].includes(
      program,
    )
  ) {
    const named = args.findIndex((w) => /^-(path|literalpath|filepath)$/i.test(w.text));
    add(named >= 0 ? [args[named + 1]?.text ?? ""] : plain.slice(0, 1));
  }
  return targets.filter((t) => t.path);
}

const DELETE_PROGRAMS = new Set(["rm", "del", "erase", "rmdir", "rd", "remove-item", "ri"]);
const MASS_TARGETS = new Set([
  "/",
  "~",
  "~/",
  ".",
  "./",
  "..",
  "../",
  "*",
  "$home",
  "c:\\",
  "c:/",
  "/c",
  ".git",
]);

/** Programmes qui listent ou testent un fichier sans en afficher le contenu. */
const LISTING_PROGRAMS = new Set(["ls", "dir", "test", "[", "test-path", "stat", "get-item", "gi"]);
const GIT_LISTING = new Set(["check-ignore", "ls-files", "status"]);
/** Programmes de recherche : leur motif est du texte, pas un fichier ni une lecture de variable. */
const SEARCH_PROGRAMS = new Set(["rg", "grep", "egrep", "fgrep", "findstr", "select-string", "sls"]);
/** Options dont la valeur est de la prose (message de commit, titre ou corps de PR). */
const MESSAGE_OPTIONS = new Set(["-m", "--message", "--title", "-t", "--body", "-b", "--notes"]);

/** Variables d'environnement qui portent un secret. */
const SECRET_VARIABLE = /^(?:\w*(?:API_KEY|_TOKEN|SECRET|PASSWORD|PASSWD|PRIVATE_KEY)\w*|ANTHROPIC_\w+)$/i;
const VARIABLE_READS = [
  /\$\{?(?:env:)?([a-z_]\w*)/gi,
  /\benv:\\?([a-z_]\w*)/gi,
  /process\.env\.([A-Za-z_]\w*)/g,
  /process\.env\[\s*['"`]([^'"`]+)['"`]\s*\]/g,
  /(?:getenv|environ(?:\.get)?|GetEnvironmentVariable)\s*[[(]\s*['"]([^'"]+)['"]/gi,
];

/** Variables sensibles lues par la commande. */
export function secretVariablesRead(/** @type {string} */ command) {
  const names = new Set();
  for (const re of VARIABLE_READS) {
    for (const match of command.matchAll(re)) {
      if (match[1] && SECRET_VARIABLE.test(match[1])) names.add(match[1]);
    }
  }
  return [...names];
}

/** Morceaux d'un mot qui pourraient être un chemin (`--env-file=.env`, `readFileSync('.env')`...). */
const pathPieces = (/** @type {string} */ text) => text.split(/[\s'"`(),;=<>|&]+|:(?![\\/])/).filter(Boolean);

/** @typedef {{ words: Word[], program: string, args: Word[] }} Segment */

const isSearch = (/** @type {Segment} */ s) =>
  SEARCH_PROGRAMS.has(s.program) || (s.program === "git" && gitParts(s.args).sub === "grep");

/** Contrôles sur la ligne entière : clés collées, variables sensibles, crochets, identité. */
function checkWholeCommand(
  /** @type {string} */ raw,
  /** @type {string} */ command,
  /** @type {Segment[]} */ segments,
  /** @type {Decision} */ d,
) {
  const secrets = findSecrets(raw);
  if (secrets.length) d.deny(`La commande contient un secret (${secrets.join(", ")}) : interdit.`);
  // Une variable citée seulement dans le motif d'une recherche (rg 'process.env.X') n'est pas lue.
  const variables = secretVariablesRead(command).filter((name) => {
    const holders = segments.filter((s) => s.words.some((w) => w.text.includes(name)));
    return holders.length === 0 || !holders.every(isSearch);
  });
  if (variables.length) {
    d.deny(
      `La commande lirait une variable sensible (${variables.join(", ")}) : sa valeur ne doit jamais s'afficher.`,
    );
  }
  if (/GetEnvironmentVariables\s*\(/i.test(command))
    d.deny("Vidage des variables d'environnement : interdit.");
  if (/(?:^|[\s;&|:])LEFTHOOK(?:_EXCLUDE)?\s*=/i.test(command)) {
    d.deny("LEFTHOOK=0 ou LEFTHOOK_EXCLUDE désactivent les crochets : interdit.");
  }
  if (/\bGIT_(?:AUTHOR|COMMITTER)_(?:NAME|EMAIL)\s*=/i.test(command)) {
    d.deny("L'identité git ne se change pas : l'unique auteur est Loth Ngassa.");
  }
}

/** Contrôles propres aux outils du dépôt ; renvoie la sous-commande git, s'il y en a une. */
function checkTool(/** @type {Segment} */ { program, args }, /** @type {Decision} */ d) {
  if (program === "git") return checkGit(args, d);
  if (program === "gh") checkGh(args, d);
  const [first, second] = positional(args).map((w) => w.text);
  if (program === "lefthook" && first === "uninstall") {
    d.deny("`lefthook uninstall` retire les crochets Git : interdit.");
  }
  if (program === "vercel" && (first === "pull" || (first === "env" && second === "pull"))) {
    d.ask("`vercel pull` écrit les variables de production en clair sur le disque : Loth valide.");
  }
  return "";
}

const DUMP = "Vidage des variables d'environnement : il afficherait les clés. Interdit.";

/** `printenv`, `env`, `set`, `Get-ChildItem env:`... affichent toutes les variables, clés comprises. */
function checkEnvironmentDump(/** @type {Segment} */ { program, args }, /** @type {Decision} */ d) {
  const plain = positional(args);
  if (program === "printenv" && plain.some((w) => SECRET_VARIABLE.test(w.text))) {
    d.deny("La commande afficherait une variable sensible : interdit.");
  }
  const bareDump =
    ((program === "printenv" || program === "env" || program === "export" || program === "declare") &&
      plain.length === 0) ||
    (program === "set" && args.length === 0);
  const driveDump =
    ["get-childitem", "gci", "ls", "dir", "get-item", "gi"].includes(program) &&
    args.some((w) => /^env:[\\/]?\*?$/i.test(w.text));
  if (bareDump || driveDump) d.deny(DUMP);
}

/** Fichiers de secrets nommés dans la commande, hors listings et hors texte (messages, motifs). */
function checkSecretFiles(
  /** @type {Segment} */ segment,
  /** @type {string} */ gitSub,
  /** @type {Decision} */ d,
) {
  const { words, program, args } = segment;
  if (LISTING_PROGRAMS.has(program) || (program === "git" && GIT_LISTING.has(gitSub))) return;
  // Indices (dans args) des mots qui sont du texte : messages, titres, motif de recherche.
  const prose = new Set();
  args.forEach((w, i) => {
    if (w.quoted) return;
    if (MESSAGE_OPTIONS.has(w.text)) prose.add(i + 1);
    if (/^--(message|title|body|notes)=/.test(w.text)) prose.add(i);
    if (/^-pattern$/i.test(w.text) && SEARCH_PROGRAMS.has(program)) prose.add(i + 1);
  });
  if (isSearch(segment) && !args.some((w) => /^-pattern$/i.test(w.text))) {
    const skipGrep = program === "git" ? 1 : 0;
    const pattern = args.findIndex((w, i) => i >= skipGrep && !w.op && (w.quoted || !w.text.startsWith("-")));
    if (pattern >= 0) prose.add(pattern);
  }
  const candidates = [words[0], ...args.filter((_w, i) => !prose.has(i))];
  const named = candidates.flatMap((w) => (w ? pathPieces(w.text) : [])).find((piece) => isSecretPath(piece));
  if (named) d.deny(`« ${named} » est un fichier de secrets : Claude ne le lit, ne le copie ni ne l'écrit.`);
}

/** Fichiers protégés écrits ou supprimés par le shell, et suppressions de masse. */
function checkWrites(
  /** @type {Segment} */ { program, args },
  /** @type {string} */ cwd,
  /** @type {string} */ root,
  /** @type {Decision} */ d,
) {
  for (const target of writeTargets(program, args)) {
    const rel = projectRelative(target.path, cwd, root);
    const protection = protectionOf(rel);
    if (protection === "guarded") {
      d.ask(
        `« ${rel} » porte un contrôle qualité ou sécurité : le modifier par l'outil d'édition, ou Loth valide cette commande.`,
      );
    } else if (protection === "generated" && !target.deletes) {
      d.deny(`« ${rel} » est produit par un outil : il ne s'écrit pas à la main.`);
    }
  }
  if (!DELETE_PROGRAMS.has(program)) return;
  const flags = flagsOf(args);
  const recursive =
    flags.some((f) => ["--recursive", "-recurse"].includes(f.toLowerCase())) ||
    args.some((w) => w.text.toLowerCase() === "/s") ||
    hasShortFlag(flags, "r") ||
    hasShortFlag(flags, "R");
  // Les options de cmd (/s, /q) ne sont pas des chemins.
  const mass = positional(args).some(
    (w) =>
      MASS_TARGETS.has(w.text.toLowerCase()) ||
      (!/^\/[a-z]$/i.test(w.text) && projectRelative(w.text, cwd, root) === ""),
  );
  if (recursive && mass)
    d.deny("Suppression récursive de la racine, du dossier courant ou de .git : interdit.");
}

/**
 * @param {{ tool_name?: string, tool_input?: any, cwd?: string }} payload
 * @param {string} [root] racine du dépôt (les tests en fournissent une autre)
 */
export function decideShell(payload, root = PROJECT_ROOT) {
  const d = new Decision();
  if (!SHELL_TOOLS.has(payload.tool_name ?? "")) return d;
  const raw = String(payload.tool_input?.command ?? "");
  const cwd = payload.cwd ?? root;
  const command = maskDocuments(raw);
  /** @type {Segment[]} */
  const segments = parseCommand(command).map((words) => ({ words, ...resolveProgram(words) }));

  checkWholeCommand(raw, command, segments, d);
  /** @type {Set<string>} */ const gitSubs = new Set();
  for (const segment of segments) {
    if (!segment.program) continue;
    const gitSub = checkTool(segment, d);
    if (gitSub) gitSubs.add(gitSub);
    checkEnvironmentDump(segment, d);
    checkSecretFiles(segment, gitSub, d);
    checkWrites(segment, cwd, root, d);
  }

  if (gitSubs.has("commit") && gitSubs.has("push")) {
    d.deny(
      "Commit et push dans la même commande : interdit (règle 5 du plan). Commiter, vérifier le résultat, puis pousser.",
    );
  }
  const usesGitOrGh = segments.some((s) => s.program === "git" || s.program === "gh");
  if (
    usesGitOrGh &&
    /co-authored-by\s*:|generated (?:with|by)\s+\[?claude|noreply@anthropic\.com/i.test(raw)
  ) {
    d.deny(
      "Ni Co-Authored-By ni mention « Generated with Claude » : l'unique auteur visible est Loth Ngassa.",
    );
  }
  return d;
}
