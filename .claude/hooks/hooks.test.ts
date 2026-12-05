/**
 * Les hooks tels que Claude Code les lance : commande lue dans .claude/settings.json, JSON de
 * l'outil sur l'entrée standard, décision lue sur la sortie standard.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT_ROOT } from "./lib/hook-io.mjs";

interface HookHandler {
  type: string;
  command: string;
  timeout?: number;
  onFailure?: string;
}
interface Settings {
  permissions: { deny: string[] };
  hooks: Record<string, { matcher: string; hooks: HookHandler[] }[]>;
}

const settings = JSON.parse(readFileSync(join(PROJECT_ROOT, ".claude", "settings.json"), "utf8")) as Settings;

/** Le script qu'une commande de settings.json lance, avec ${CLAUDE_PROJECT_DIR} résolu. */
function scriptOf(command: string) {
  const match = /^node "\$\{CLAUDE_PROJECT_DIR\}\/([^"]+)"$/.exec(command);
  if (!match?.[1]) throw new Error(`Commande de hook inattendue : ${command}`);
  return join(PROJECT_ROOT, match[1]);
}

/** Les hooks déclarés pour un événement et un outil donnés. */
function hooksFor(event: string, tool: string) {
  return (settings.hooks[event] ?? [])
    .filter((group) => group.matcher.split("|").includes(tool))
    .flatMap((group) => group.hooks);
}

/** Lance un hook comme Claude Code : JSON sur stdin, décision sur stdout. */
function run(script: string, payload: unknown) {
  const result = spawnSync(process.execPath, [script], {
    cwd: PROJECT_ROOT,
    input: typeof payload === "string" ? payload : JSON.stringify(payload),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: PROJECT_ROOT },
  });
  const decision = result.stdout.trim()
    ? (JSON.parse(result.stdout) as { hookSpecificOutput: { permissionDecision: string } }).hookSpecificOutput
        .permissionDecision
    : null;
  return { status: result.status, decision, stderr: result.stderr };
}

/** Décision combinée de tous les hooks PreToolUse d'un outil (le refus l'emporte). */
function preToolUse(tool: string, toolInput: Record<string, unknown>) {
  const decisions = hooksFor("PreToolUse", tool).map(
    (h) =>
      run(scriptOf(h.command), {
        hook_event_name: "PreToolUse",
        tool_name: tool,
        tool_input: toolInput,
        cwd: PROJECT_ROOT,
      }).decision,
  );
  if (decisions.includes("deny")) return "deny";
  return decisions.includes("ask") ? "ask" : null;
}

describe("critères d'acceptation du ticket #22", () => {
  it("un `git push --no-verify` est refusé, en Bash comme en PowerShell", () => {
    expect(preToolUse("Bash", { command: "git push --no-verify origin feat/22-claude-code" })).toBe("deny");
    expect(preToolUse("PowerShell", { command: "git push origin feat/22-claude-code --no-verify" })).toBe(
      "deny",
    );
    expect(settings.permissions.deny).toContain("Bash(git push --no-verify *)");
    expect(settings.permissions.deny).toContain("PowerShell(git push --no-verify *)");
  });

  it("une lecture de .env est refusée, par l'outil Read comme par le shell", () => {
    expect(preToolUse("Read", { file_path: join(PROJECT_ROOT, ".env") })).toBe("deny");
    expect(preToolUse("Read", { file_path: join(PROJECT_ROOT, "apps", "web", ".env.local") })).toBe("deny");
    expect(preToolUse("Bash", { command: "cat .env" })).toBe("deny");
    expect(preToolUse("PowerShell", { command: "Get-Content apps/web/.env.local" })).toBe("deny");
    expect(settings.permissions.deny).toContain("Read(**/.env)");
  });

  it("le travail normal passe", () => {
    expect(preToolUse("Bash", { command: "pnpm test && git status --short" })).toBeNull();
    expect(preToolUse("Read", { file_path: join(PROJECT_ROOT, "README.md") })).toBeNull();
    expect(
      preToolUse("Edit", { file_path: join(PROJECT_ROOT, "packages", "core", "src", "index.ts") }),
    ).toBeNull();
  });
});

describe("câblage de .claude/settings.json", () => {
  it("chaque commande de hook lance un script qui existe", () => {
    const handlers = Object.values(settings.hooks).flatMap((groups) => groups.flatMap((g) => g.hooks));
    expect(handlers.length).toBe(3);
    for (const handler of handlers) {
      expect(handler.type).toBe("command");
      expect(existsSync(scriptOf(handler.command)), handler.command).toBe(true);
    }
  });

  it("branche chaque hook sur les bons outils", () => {
    const script = (event: string, tool: string) => hooksFor(event, tool).map((h) => scriptOf(h.command));
    for (const tool of ["Bash", "PowerShell"]) {
      expect(script("PreToolUse", tool)).toEqual([join(PROJECT_ROOT, ".claude/hooks/guard-shell.mjs")]);
    }
    for (const tool of ["Read", "Grep", "Edit", "Write", "MultiEdit", "NotebookEdit"]) {
      expect(script("PreToolUse", tool)).toEqual([join(PROJECT_ROOT, ".claude/hooks/protected-files.mjs")]);
    }
    for (const tool of ["Edit", "Write", "MultiEdit"]) {
      expect(script("PostToolUse", tool)).toEqual([
        join(PROJECT_ROOT, ".claude/hooks/format-after-edit.mjs"),
      ]);
    }
  });

  it("les garde-fous bloquent l'action s'ils échouent ou dépassent leur délai", () => {
    for (const handler of (settings.hooks.PreToolUse ?? []).flatMap((g) => g.hooks)) {
      expect(handler.onFailure).toBe("block");
      expect(handler.timeout).toBeGreaterThan(0);
    }
  });

  it("refuse la lecture des fichiers de secrets dans les permissions", () => {
    for (const rule of [
      "Read(**/.env.local)",
      "Read(**/.env.*.local)",
      "Read(**/.vercel/**)",
      "Read(**/*.pem)",
    ]) {
      expect(settings.permissions.deny).toContain(rule);
    }
  });
});

describe("échec fermé des garde-fous", () => {
  it("une entrée illisible est refusée", () => {
    const result = run(join(PROJECT_ROOT, ".claude/hooks/guard-shell.mjs"), "pas du JSON");
    expect(result.status).toBe(0);
    expect(result.decision).toBe("deny");
  });

  it.each(["guard-shell.mjs", "protected-files.mjs"])(
    "%s sans sa bibliothèque bloque l'action (code 2)",
    (name) => {
      const alone = mkdtempSync(join(tmpdir(), "bouclier-hook-"));
      try {
        copyFileSync(join(PROJECT_ROOT, ".claude", "hooks", name), join(alone, name));
        const result = run(join(alone, name), { tool_name: "Bash", tool_input: { command: "ls" } });
        expect(result.status).toBe(2);
        expect(result.stderr).toMatch(/en panne, action refusée/);
      } finally {
        rmSync(alone, { recursive: true, force: true });
      }
    },
  );

  it("le format après édition ne bloque jamais (échec ouvert)", () => {
    const alone = mkdtempSync(join(tmpdir(), "bouclier-hook-"));
    try {
      copyFileSync(
        join(PROJECT_ROOT, ".claude/hooks/format-after-edit.mjs"),
        join(alone, "format-after-edit.mjs"),
      );
      const result = run(join(alone, "format-after-edit.mjs"), { tool_name: "Edit", tool_input: {} });
      expect(result.status).toBe(0);
    } finally {
      rmSync(alone, { recursive: true, force: true });
    }
  });
});
