import { describe, expect, it } from "vitest";
import { PROJECT_ROOT } from "./hook-io.mjs";
import {
  maskDocuments,
  parseCommand,
  resolveProgram,
  decideShell,
  secretVariablesRead,
} from "./shell-rules.mjs";

type Tool = "Bash" | "PowerShell";
const decide = (command: string, tool: Tool = "Bash") =>
  decideShell({ tool_name: tool, tool_input: { command }, cwd: PROJECT_ROOT });
const levelOf = (command: string, tool: Tool = "Bash") => decide(command, tool).level;

// Clé factice assemblée à l'exécution : le fichier ne contient aucun secret (crochet, gitleaks).
const FAKE_ANTHROPIC_KEY = ["sk", "ant", "api03", "x".repeat(24)].join("-");

describe("garde-fou shell : refuse ce qui contourne un contrôle", () => {
  it.each([
    "git push --no-verify origin feat/22-claude-code",
    "git push origin feat/22-claude-code --no-verify",
    "git -C . push --no-verify",
    'git commit --no-verify -m "fix(core): x"',
    'git commit -nm "fix(core): x"',
    'LEFTHOOK=0 git commit -m "fix(core): x"',
    'export LEFTHOOK_EXCLUDE=secrets && git commit -m "x"',
    "git -c core.hooksPath=/dev/null commit -m x",
    "git config core.hooksPath .sans-crochets",
    "git config --unset core.hooksPath",
    "pnpm exec lefthook uninstall",
    "npx lefthook uninstall",
  ])("%s", (command) => {
    expect(levelOf(command)).toBe("deny");
  });

  it("lit aussi les commandes PowerShell", () => {
    expect(levelOf('$env:LEFTHOOK = "0"; git commit -m "x"', "PowerShell")).toBe("deny");
    expect(levelOf('& "C:\\Program Files\\Git\\cmd\\git.exe" push --no-verify', "PowerShell")).toBe("deny");
  });

  it("explique le refus à Claude", () => {
    expect(decide("git push --no-verify").reasons.join(" ")).toMatch(/--no-verify/);
  });
});

describe("garde-fou shell : protège les branches publiées et main", () => {
  it.each([
    "git push --force origin feat/22-claude-code",
    "git push -f",
    "git push -fu origin feat/x",
    "git push origin +feat/x",
    "git push origin :feat/x",
    "git push --delete origin feat/x",
    "git push --mirror",
    "git push origin main",
    "git push origin HEAD:main",
    "git push origin feat/x:refs/heads/main",
    "git filter-repo --path secrets.txt --invert-paths",
    "gh pr merge 52 --rebase",
    "gh api -X PUT repos/lothngassa/bouclier/pulls/52/merge",
    "gh repo delete lothngassa/bouclier --yes",
  ])("refuse : %s", (command) => {
    expect(levelOf(command)).toBe("deny");
  });

  it.each([
    "git push --force-with-lease",
    "git push --force-with-lease origin feat/22-claude-code",
    "git push --force-with-lease=feat/x:abc123 origin feat/x",
  ])("demande l'accord de Loth : %s", (command) => {
    expect(levelOf(command)).toBe("ask");
  });

  it("refuse le commit et le push dans la même commande (règle 5 du plan)", () => {
    expect(levelOf('git commit -m "docs(claude): x" && git push')).toBe("deny");
    expect(levelOf('git commit -m "x"; git push', "PowerShell")).toBe("deny");
  });
});

describe("garde-fou shell : seul Loth apparaît dans l'historique", () => {
  it.each([
    'git commit -m "feat(core): x" -m "Co-Authored-By: Claude <noreply@anthropic.com>"',
    "git commit -F- <<'EOF'\nfeat(core): x\n\nCo-authored-by: Bot <bot@example.com>\nEOF",
    'gh pr create --title "x" --body "Generated with [Claude Code](https://claude.com)"',
    'git commit --author="Robot <robot@example.com>" -m "x"',
    "git config user.email robot@example.com",
    "git -c user.name=Robot commit -m x",
    'GIT_AUTHOR_NAME=Robot git commit -m "x"',
  ])("%s", (command) => {
    expect(levelOf(command)).toBe("deny");
  });

  it("laisse un message qui parle de Claude Code sans attribution", () => {
    expect(levelOf('git commit -m "feat(claude): hooks de Claude Code testés"')).toBeNull();
  });
});

describe("garde-fou shell : aucun secret ne s'affiche", () => {
  it.each<[string, Tool]>([
    ["cat .env", "Bash"],
    ["cat apps/web/.env.local", "Bash"],
    ["head -n 3 .env.production", "Bash"],
    ["less ./apps/web/.env", "Bash"],
    ["source .env", "Bash"],
    ["cp .env /tmp/copie", "Bash"],
    ["docker run --env-file=.env image", "Bash"],
    ["cat ~/.ssh/id_ed25519", "Bash"],
    ["cat .vercel/project.json", "Bash"],
    ["grep -r KEY .env", "Bash"],
    ["node -e \"console.log(require('fs').readFileSync('.env', 'utf8'))\"", "Bash"],
    ["Get-Content .env", "PowerShell"],
    ["type apps\\web\\.env.local", "PowerShell"],
    ["Select-String -Path .env -Pattern KEY", "PowerShell"],
    ["[IO.File]::ReadAllText('.env')", "PowerShell"],
  ])("fichier de secrets : %s", (command, tool) => {
    expect(levelOf(command, tool)).toBe("deny");
  });

  it.each<[string, Tool]>([
    ["echo $ANTHROPIC_API_KEY", "Bash"],
    ['echo "clé : ${ANTHROPIC_API_KEY}"', "Bash"],
    ['node -e "console.log(process.env.ANTHROPIC_API_KEY)"', "Bash"],
    ["printenv ANTHROPIC_API_KEY", "Bash"],
    ["printenv", "Bash"],
    ["env", "Bash"],
    ["env | sort", "Bash"],
    ["export -p", "Bash"],
    ["Write-Output $env:ANTHROPIC_API_KEY", "PowerShell"],
    ["Get-ChildItem env:", "PowerShell"],
    ["Get-Item env:GITHUB_TOKEN", "PowerShell"],
    ["[Environment]::GetEnvironmentVariables()", "PowerShell"],
    ["gh auth token", "Bash"],
    ["gh auth status --show-token", "Bash"],
    ["git credential fill", "Bash"],
  ])("variable ou jeton : %s", (command, tool) => {
    expect(levelOf(command, tool)).toBe("deny");
  });

  it("refuse une clé collée dans une commande", () => {
    const decision = decide(`curl -H "x-api-key: ${FAKE_ANTHROPIC_KEY}" https://api.anthropic.com/v1/models`);
    expect(decision.level).toBe("deny");
    expect(decision.reasons.join(" ")).toMatch(/clé API Anthropic/);
  });

  it("demande l'accord avant d'écrire les variables de production sur le disque", () => {
    expect(levelOf("vercel env pull")).toBe("ask");
    expect(levelOf("pnpm dlx vercel pull --yes")).toBe("ask");
  });
});

describe("garde-fou shell : travail destructeur et fichiers protégés", () => {
  it.each<[string, Tool]>([
    ["rm -rf .", "Bash"],
    ["rm -rf .git", "Bash"],
    ["rm -rf ./", "Bash"],
    ["Remove-Item -Recurse -Force .", "PowerShell"],
    ["sed -i 's/a/b/' pnpm-lock.yaml", "Bash"],
    ["echo x > apps/web/next-env.d.ts", "Bash"],
  ])("refuse : %s", (command, tool) => {
    expect(levelOf(command, tool)).toBe("deny");
  });

  it.each<[string, Tool]>([
    ["git reset --hard origin/main", "Bash"],
    ["git clean -fd", "Bash"],
    ["git checkout -- .", "Bash"],
    ["git restore apps/web/src/lib/cn.ts", "Bash"],
    ["git restore -s HEAD~1 apps/web/src/lib/cn.ts", "Bash"],
    ["git stash drop", "Bash"],
    ["git branch -D feat/abandon", "Bash"],
    ["git worktree remove --force ../wt/x", "Bash"],
    ['echo ".cache" >> .gitignore', "Bash"],
    ["sed -i.bak 's/90/50/' vitest.config.ts", "Bash"],
    ["cp /tmp/ci.yml .github/workflows/ci.yml", "Bash"],
    ["rm .github/workflows/ci.yml", "Bash"],
    ["Set-Content -Path lefthook.yml -Value x", "PowerShell"],
    ["gh repo edit --description x", "Bash"],
  ])("demande l'accord de Loth : %s", (command, tool) => {
    expect(levelOf(command, tool)).toBe("ask");
  });

  it("un refus l'emporte sur une demande, et seules ses raisons sont données", () => {
    const decision = decide("git reset --hard && git push --no-verify");
    expect(decision.level).toBe("deny");
    expect(decision.reasons.join(" ")).not.toMatch(/reset/);
  });
});

describe("garde-fou shell : le travail normal passe sans friction", () => {
  it.each<[string, Tool]>([
    ["pnpm test", "Bash"],
    [
      "pnpm format:check && pnpm typecheck && pnpm lint && pnpm test && pnpm --filter @bouclier/web build",
      "Bash",
    ],
    ["git status --short && git log --oneline -5 2>&1", "Bash"],
    ["git add .claude CLAUDE.md vitest.config.ts", "Bash"],
    ['git commit -m "feat(claude): garde-fou qui refuse --no-verify et la lecture des .env"', "Bash"],
    ['git commit -am "fix(core): x"', "Bash"],
    [
      "git commit -F- <<'EOF'\nfeat(claude): garde-fou shell\n\nRefuse --no-verify, cat .env et LEFTHOOK=0.\nEOF",
      "Bash",
    ],
    [
      "git commit -F- @'\nfeat(claude): garde-fou shell\n\nRefuse --no-verify et Get-Content .env.\n'@",
      "PowerShell",
    ],
    ["git push -u origin feat/22-claude-code", "Bash"],
    ["git push", "Bash"],
    ["git fetch origin && git rebase origin/main", "Bash"],
    ["git restore --staged apps/web/src/lib/cn.ts", "Bash"],
    ["git checkout feat/22-claude-code", "Bash"],
    ["git config --get core.hooksPath", "Bash"],
    ["git diff origin/main...HEAD --stat", "Bash"],
    ['gh pr create --draft --title "feat(claude): x" --body "Closes #22. Lecture des .env refusée."', "Bash"],
    ["gh pr view 49 --json state,isDraft", "Bash"],
    ['rg -n "process.env.ANTHROPIC_API_KEY" apps packages', "Bash"],
    ['grep -rn "ANTHROPIC_API_KEY" packages/infra/src', "Bash"],
    ['rg "\\.env" .gitignore', "Bash"],
    ["cat .env.example", "Bash"],
    ["ls -la .env", "Bash"],
    ["git check-ignore -v .env", "Bash"],
    ["rm -rf node_modules apps/web/.next coverage", "Bash"],
    ["echo $PATH && echo $HOME", "Bash"],
    ["env NODE_ENV=production node scripts/smoke.ts http://localhost:3000", "Bash"],
    ["pnpm smoke https://bouclier-jet.vercel.app", "Bash"],
    ["git status; git log -3", "PowerShell"],
    ["Remove-Item -Recurse -Force apps/web/.next", "PowerShell"],
    ["Get-ChildItem -Force .claude", "PowerShell"],
    ["Write-Output $env:PATH", "PowerShell"],
  ])("%s", (command, tool) => {
    expect(decide(command, tool).reasons).toEqual([]);
  });

  it("ne s'occupe que des outils shell", () => {
    expect(decideShell({ tool_name: "Read", tool_input: { command: "cat .env" } }).level).toBeNull();
  });
});

describe("lecture de la ligne de commande", () => {
  it("découpe sur les opérateurs, en respectant les guillemets", () => {
    const segments = parseCommand('git commit -m "a && b; c | d" && git push | tee out.txt');
    expect(segments.map((words) => words.map((w) => w.text))).toEqual([
      ["git", "commit", "-m", "a && b; c | d"],
      ["git", "push"],
      ["tee", "out.txt"],
    ]);
  });

  it("isole les redirections", () => {
    const [words] = parseCommand("echo x>>.gitignore 2>&1");
    expect(words?.map((w) => [w.text, w.op])).toEqual([
      ["echo", false],
      ["x", false],
      [">>", true],
      [".gitignore", false],
      ["2", false],
      [">", true],
      ["&1", false],
    ]);
  });

  it("neutralise le corps des heredocs et des here-strings", () => {
    expect(maskDocuments("cat <<'EOF' | git commit -F-\n--no-verify\nEOF\necho fin")).toBe(
      "cat <<TEXTE | git commit -F-\necho fin",
    );
    expect(maskDocuments("$m = @'\n--no-verify\n'@")).toBe('$m = "TEXTE"');
    expect(maskDocuments('git commit -F- <<< "x"\ngit push --no-verify')).toContain("--no-verify");
  });

  it("reste rapide sur une commande piégée (pas de retour arrière exponentiel)", () => {
    const traps = [
      "cat <<EOF\n".repeat(20_000),
      "$m = @'\n".repeat(20_000),
      `git commit -m "${"a".repeat(1_000_000)}`,
      `${"$ANTHROPIC".repeat(50_000)} ${"env:x".repeat(50_000)}`,
      "a&&".repeat(100_000),
    ];
    for (const trap of traps) {
      const started = performance.now();
      decide(trap);
      expect(performance.now() - started).toBeLessThan(2_000);
    }
  });

  it("retrouve le programme derrière les lanceurs", () => {
    const program = (command: string) => resolveProgram(parseCommand(command)[0] ?? []).program;
    expect(program("FOO=1 BAR=2 git push")).toBe("git");
    expect(program("env -i NODE_ENV=test node x.mjs")).toBe("node");
    expect(program("pnpm exec lefthook run pre-commit")).toBe("lefthook");
    expect(program("npx -y prettier --check .")).toBe("prettier");
    expect(program('& "C:\\Program Files\\Git\\cmd\\git.exe" status')).toBe("git");
  });

  it("reconnaît les lectures de variables sensibles, pas les autres", () => {
    expect(secretVariablesRead("echo $ANTHROPIC_API_KEY $GH_TOKEN $PATH $env:VERCEL_TOKEN")).toEqual([
      "ANTHROPIC_API_KEY",
      "GH_TOKEN",
      "VERCEL_TOKEN",
    ]);
    expect(secretVariablesRead('os.environ.get("DB_PASSWORD")')).toEqual(["DB_PASSWORD"]);
  });
});
