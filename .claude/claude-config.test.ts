/**
 * Skills et agents du projet : bien formés (Claude Code les charge) et documentés
 * (critère d'acceptation du ticket #22 : chaque skill et agent a un usage documenté).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PROJECT_ROOT } from "./hooks/lib/hook-io.mjs";

const CLAUDE_DIR = join(PROJECT_ROOT, ".claude");
const README = readFileSync(join(CLAUDE_DIR, "README.md"), "utf8");
const CLAUDE_MD = readFileSync(join(PROJECT_ROOT, "CLAUDE.md"), "utf8");

/** Ce que le ticket #22 demande, au minimum. */
const TICKET_SKILLS = ["quality-gate", "add-detection-rule", "adr-new", "demo-check"];
const TICKET_AGENTS = ["security-auditor", "fraud-red-team", "ux-critic", "docs-consistency"];

/**
 * En-tête YAML simple (une clé par ligne). Une valeur non citée ne doit pas contenir « : »,
 * que YAML lirait comme une nouvelle clé : en français, les descriptions sont donc citées.
 */
function frontmatter(file: string) {
  const text = readFileSync(file, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!match?.[1] || match[2] === undefined) throw new Error(`${file} : en-tête --- absent`);
  const fields: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([a-zA-Z-]+):\s*(.*)$/.exec(line);
    if (!pair?.[1]) throw new Error(`${file} : ligne d'en-tête illisible « ${line} »`);
    const raw = pair[2] ?? "";
    const quoted = /^"(.*)"$/.exec(raw);
    if (!quoted && raw.includes(": ")) throw new Error(`${file} : valeur à citer pour ${pair[1]}`);
    fields[pair[1]] = quoted?.[1] ?? raw;
  }
  return { fields, body: match[2] };
}

const skills = readdirSync(join(CLAUDE_DIR, "skills"));
const agents = readdirSync(join(CLAUDE_DIR, "agents")).map((f) => f.replace(/\.md$/, ""));

describe("skills du projet", () => {
  it("couvrent celles du ticket", () => {
    expect(skills).toEqual(expect.arrayContaining(TICKET_SKILLS));
  });

  it.each(skills)("%s : en-tête valide et section « Quand l'utiliser »", (name) => {
    const file = join(CLAUDE_DIR, "skills", name, "SKILL.md");
    expect(existsSync(file)).toBe(true);
    const { fields, body } = frontmatter(file);
    expect(fields.name).toBe(name);
    expect(fields.description?.length).toBeGreaterThan(80);
    expect(fields.description?.length).toBeLessThanOrEqual(1_536);
    expect(body).toMatch(/^## Quand l'utiliser$/m);
  });

  it.each(skills)("%s : usage documenté dans .claude/README.md et cité dans CLAUDE.md", (name) => {
    expect(README).toMatch(new RegExp(`\\| \`/${name}\`\\s+\\|`));
    expect(CLAUDE_MD).toContain(`/${name}`);
  });
});

describe("agents du projet", () => {
  it("couvrent ceux du ticket", () => {
    expect(agents).toEqual(expect.arrayContaining(TICKET_AGENTS));
  });

  it.each(agents)("%s : en-tête valide, outils limités, sans droit d'édition", (name) => {
    const { fields, body } = frontmatter(join(CLAUDE_DIR, "agents", `${name}.md`));
    expect(fields.name).toBe(name);
    expect(fields.description?.length).toBeGreaterThan(80);
    expect(["opus", "sonnet", "haiku", "fable", "inherit"]).toContain(fields.model);
    const tools = (fields.tools ?? "").split(",").map((t) => t.trim());
    expect(tools).toContain("Read");
    expect(tools).not.toContain("Edit");
    expect(body).toMatch(/^## Règles$/m);
    expect(body).toMatch(/aucun fichier du dépôt/);
  });

  it.each(agents)("%s : usage documenté dans .claude/README.md et cité dans CLAUDE.md", (name) => {
    expect(README).toMatch(new RegExp(`\\| \`${name}\`\\s+\\|`));
    expect(CLAUDE_MD).toContain(`\`${name}\``);
  });
});

describe("textes de l'outillage", () => {
  const files = [
    join(PROJECT_ROOT, "CLAUDE.md"),
    join(CLAUDE_DIR, "README.md"),
    ...skills.map((s) => join(CLAUDE_DIR, "skills", s, "SKILL.md")),
    ...agents.map((a) => join(CLAUDE_DIR, "agents", `${a}.md`)),
  ];

  it.each(files.map((f) => [f.slice(PROJECT_ROOT.length + 1)]))(
    "%s : ni tiret long ni point médian",
    (rel) => {
      const text = readFileSync(join(PROJECT_ROOT, rel), "utf8");
      expect(text).not.toMatch(/[—·]/);
    },
  );
});
