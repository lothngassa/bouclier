import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { decideFile } from "./file-rules.mjs";
import { Decision, PROJECT_ROOT, globToRegExp, preToolUseOutput, projectRelative } from "./hook-io.mjs";
import { findSecrets, isSecretPath, protectionOf } from "./paths.mjs";

const inRepo = (...parts: string[]) => join(PROJECT_ROOT, ...parts);
const levelOf = (tool: string, input: Record<string, unknown>) =>
  decideFile({ tool_name: tool, tool_input: input, cwd: PROJECT_ROOT }).level;

// Secrets factices assemblés à l'exécution : le fichier n'en contient aucun (crochet, gitleaks).
const FAKE = {
  anthropic: ["sk", "ant", "api03", "y".repeat(24)].join("-"),
  github: ["ghp", "z".repeat(36)].join("_"),
  privateKey: ["-----BEGIN", "RSA", "PRIVATE", "KEY-----"].join(" "),
};

describe("fichiers protégés : les secrets ne se lisent ni ne s'écrivent", () => {
  it.each([
    [".env"],
    ["apps/web/.env.local"],
    [".env.production"],
    [".env.development.local"],
    [".vercel/project.json"],
    ["certs/server.pem"],
    ["google-credentials.json"],
  ])("lecture refusée : %s", (rel) => {
    expect(levelOf("Read", { file_path: inRepo(rel) })).toBe("deny");
  });

  it("refuse aussi hors du dépôt (clé SSH, identifiants git)", () => {
    expect(levelOf("Read", { file_path: join(tmpdir(), ".ssh", "id_ed25519") })).toBe("deny");
    expect(levelOf("Read", { file_path: join(tmpdir(), ".git-credentials") })).toBe("deny");
  });

  it("refuse une recherche qui vise des fichiers de secrets", () => {
    expect(levelOf("Grep", { pattern: "KEY", path: inRepo(".env") })).toBe("deny");
    expect(levelOf("Grep", { pattern: "KEY", glob: ".env*" })).toBe("deny");
    expect(levelOf("Grep", { pattern: "KEY", glob: "**/*.pem" })).toBe("deny");
    expect(levelOf("Grep", { pattern: "ANTHROPIC_API_KEY", glob: "*.ts" })).toBeNull();
  });

  it("refuse l'écriture d'un fichier de secrets", () => {
    expect(levelOf("Write", { file_path: inRepo("apps/web/.env.local"), content: "X=1" })).toBe("deny");
  });

  it("laisse lire le modèle .env.example et le code", () => {
    expect(levelOf("Read", { file_path: inRepo(".env.example") })).toBeNull();
    expect(levelOf("Read", { file_path: inRepo("packages/core/src/rules/registry.ts") })).toBeNull();
  });

  it("refuse d'écrire une clé dans n'importe quel fichier", () => {
    const file = inRepo("apps/web/src/lib/config.ts");
    expect(levelOf("Write", { file_path: file, content: `export const KEY = "${FAKE.anthropic}";` })).toBe(
      "deny",
    );
    expect(levelOf("Edit", { file_path: file, old_string: "a", new_string: FAKE.github })).toBe("deny");
    expect(
      levelOf("MultiEdit", { file_path: file, edits: [{ old_string: "a", new_string: FAKE.privateKey }] }),
    ).toBe("deny");
    const reasons = decideFile({
      tool_name: "Write",
      tool_input: { file_path: file, content: FAKE.anthropic },
    });
    expect(reasons.reasons.join(" ")).toMatch(/clé API Anthropic/);
  });
});

describe("fichiers protégés : fichiers générés et garde-fous", () => {
  it.each([
    ["pnpm-lock.yaml"],
    ["apps/web/next-env.d.ts"],
    ["node_modules/zod/index.js"],
    ["apps/web/.next/server/app.js"],
    ["coverage/index.html"],
  ])("écriture refusée (fichier généré) : %s", (rel) => {
    expect(levelOf("Edit", { file_path: inRepo(rel), old_string: "a", new_string: "b" })).toBe("deny");
  });

  it.each([
    ["lefthook.yml"],
    [".github/workflows/ci.yml"],
    [".github/rulesets/main.json"],
    ["package.json"],
    ["apps/web/package.json"],
    ["tsconfig.base.json"],
    ["apps/web/tsconfig.json"],
    ["apps/web/next.config.ts"],
    ["apps/web/eslint.config.mjs"],
    ["vitest.config.ts"],
    ["commitlint.config.mjs"],
    ["scripts/guard-secrets.mjs"],
    [".gitignore"],
    ["CLAUDE.md"],
    [".claude/settings.json"],
    [".claude/hooks/guard-shell.mjs"],
  ])("Loth valide la modification : %s", (rel) => {
    expect(levelOf("Edit", { file_path: inRepo(rel), old_string: "a", new_string: "b" })).toBe("ask");
  });

  it.each([
    ["packages/core/src/rules/sender.rules.ts"],
    ["apps/web/src/features/analysis/workbench.tsx"],
    [".claude/skills/quality-gate/SKILL.md"],
    ["docs/adr/0005-exemple.md"],
  ])("écriture libre : %s", (rel) => {
    expect(levelOf("Write", { file_path: inRepo(rel), content: "x" })).toBeNull();
  });

  it("laisse lire un garde-fou : seule sa modification est contrôlée", () => {
    expect(levelOf("Read", { file_path: inRepo("lefthook.yml") })).toBeNull();
  });

  it("résout un chemin relatif depuis le dossier de la session", () => {
    expect(levelOf("Edit", { file_path: "lefthook.yml", new_string: "x" })).toBe("ask");
  });

  it("ne protège pas les fichiers des autres projets", () => {
    expect(levelOf("Write", { file_path: join(tmpdir(), "package.json"), content: "{}" })).toBeNull();
  });

  it("ignore les outils qu'il ne surveille pas", () => {
    expect(levelOf("Glob", { pattern: "**/.env" })).toBeNull();
    expect(levelOf("Bash", { command: "cat .env" })).toBeNull();
  });
});

describe("bibliothèque commune des hooks", () => {
  it("reconnaît les fichiers de secrets, pas leurs voisins", () => {
    for (const path of [
      ".env",
      "a/b/.env.test",
      "C:\\x\\.env.local",
      "id_rsa",
      "x/.vercel",
      "gh/hosts.yml",
    ]) {
      expect(isSecretPath(path), path).toBe(true);
    }
    for (const path of [".env.example", ".envrc", "environment.ts", "keys.ts", "README.md"]) {
      expect(isSecretPath(path), path).toBe(false);
    }
  });

  it("reconnaît les formats de clés", () => {
    expect(findSecrets(`${FAKE.anthropic} et ${FAKE.github}`)).toEqual(["clé API Anthropic", "jeton GitHub"]);
    expect(findSecrets("ANTHROPIC_API_KEY=")).toEqual([]);
  });

  it("classe les chemins du dépôt", () => {
    expect(protectionOf("pnpm-lock.yaml")).toBe("generated");
    expect(protectionOf(".github/workflows/ci.yml")).toBe("guarded");
    expect(protectionOf("packages/core/src/index.ts")).toBeNull();
    expect(protectionOf(null)).toBeNull();
  });

  it("traduit les motifs glob", () => {
    expect(globToRegExp("**/package.json").test("package.json")).toBe(true);
    expect(globToRegExp("**/package.json").test("apps/web/package.json")).toBe(true);
    expect(globToRegExp(".github/**").test(".github/workflows/ci.yml")).toBe(true);
    expect(globToRegExp("tsconfig*.json").test("tsconfig.base.json")).toBe(true);
    expect(globToRegExp("tsconfig*.json").test("apps/tsconfig.json")).toBe(false);
  });

  it("situe un chemin par rapport au dépôt", () => {
    expect(projectRelative(inRepo("apps", "web", "x.ts"))).toBe("apps/web/x.ts");
    expect(projectRelative(PROJECT_ROOT)).toBe("");
    expect(projectRelative(join(PROJECT_ROOT, "..", "ailleurs.ts"))).toBeNull();
    expect(projectRelative("")).toBeNull();
  });

  it.runIf(process.platform === "win32")("comprend les chemins Git Bash sous Windows", () => {
    const gitBash = PROJECT_ROOT.replace(/^([A-Za-z]):\\/, (_m, drive: string) => `/${drive.toLowerCase()}/`);
    expect(projectRelative(`${gitBash.replaceAll("\\", "/")}/apps/web/x.ts`)).toBe("apps/web/x.ts");
  });

  it("répond au format PreToolUse, refus prioritaire", () => {
    const decision = new Decision();
    expect(preToolUseOutput(decision)).toBeNull();
    decision.ask("une demande");
    decision.deny("un refus");
    decision.deny("un refus");
    expect(preToolUseOutput(decision)).toEqual({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "[Bouclier] un refus",
      },
    });
  });
});
