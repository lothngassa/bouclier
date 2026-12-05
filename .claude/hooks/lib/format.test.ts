import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { formatEditedFile, postToolUseOutput } from "./format.mjs";
import { PROJECT_ROOT } from "./hook-io.mjs";

// Les fichiers d'essai vivent dans le dépôt : c'est là que la configuration Prettier s'applique.
const DIR = join(PROJECT_ROOT, ".claude", "hooks", `.essai-format-${process.pid}`);
const write = (name: string, content: string) => {
  const file = join(DIR, name);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
  return file;
};
const edit = (file: string, tool = "Edit") =>
  formatEditedFile({ tool_name: tool, tool_input: { file_path: file }, cwd: PROJECT_ROOT });
/** `prettier --check`, exactement comme `pnpm format:check` et la CI. */
const prettierCheck = (file: string) =>
  spawnSync(
    process.execPath,
    [join(PROJECT_ROOT, "node_modules", "prettier", "bin", "prettier.cjs"), "--check", file],
    {
      cwd: PROJECT_ROOT,
      encoding: "utf8",
    },
  ).status;

beforeAll(() => mkdirSync(DIR, { recursive: true }));
afterAll(() => rmSync(DIR, { recursive: true, force: true }));

describe("format après édition", () => {
  it("reformate un fichier TypeScript avec la configuration du dépôt", async () => {
    const file = write("brouillon.ts", 'const   x = {a:1,\n b:"deux"}\nexport default x\n');
    expect(prettierCheck(file)).not.toBe(0);
    const result = await edit(file);
    expect(result.status).toBe("formatted");
    expect(readFileSync(file, "utf8")).toBe('const x = { a: 1, b: "deux" };\nexport default x;\n');
    expect(prettierCheck(file)).toBe(0);
  });

  it("trie les classes Tailwind comme la CI (plugin du dépôt)", async () => {
    const file = write(
      "Carte.tsx",
      'export const Carte = () => <div className="p-4 flex text-sm">x</div>;\n',
    );
    expect((await edit(file, "Write")).status).toBe("formatted");
    expect(prettierCheck(file)).toBe(0);
  });

  it("ne touche pas un fichier déjà propre", async () => {
    const file = write("propre.md", "# Titre\n\nUn paragraphe.\n");
    expect((await edit(file, "MultiEdit")).status).toBe("unchanged");
  });

  it("signale un fichier invalide sans le modifier ni bloquer l'édition", async () => {
    const source = "const = ;\n";
    const file = write("casse.ts", source);
    const result = await edit(file);
    expect(result.status).toBe("error");
    expect(readFileSync(file, "utf8")).toBe(source);
    expect(postToolUseOutput(result)?.hookSpecificOutput.additionalContext).toMatch(/casse\.ts/);
  });

  it("respecte .prettierignore et les extensions inconnues", async () => {
    expect((await edit(write("dist/genere.ts", "const   x=1\n"))).status).toBe("skipped");
    expect((await edit(write("notes.xyz", "a   b\n"))).status).toBe("skipped");
  });

  it("ignore les fichiers hors du dépôt et les autres outils", async () => {
    const outside = mkdtempSync(join(tmpdir(), "bouclier-format-"));
    try {
      const file = join(outside, "ailleurs.ts");
      writeFileSync(file, "const   x=1\n");
      expect((await edit(file)).status).toBe("skipped");
      expect(readFileSync(file, "utf8")).toBe("const   x=1\n");
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
    expect((await edit(write("lu.ts", "const   x=1\n"), "Read")).status).toBe("skipped");
  });

  it("ne parle à Claude que s'il y a quelque chose à dire", () => {
    expect(postToolUseOutput({ status: "unchanged", file: "a.ts" })).toBeNull();
    expect(postToolUseOutput({ status: "skipped" })).toBeNull();
    expect(postToolUseOutput({ status: "formatted", file: "a.ts" })).toEqual({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: "Prettier a reformaté a.ts : relire le fichier avant de le modifier à nouveau.",
      },
    });
  });
});
