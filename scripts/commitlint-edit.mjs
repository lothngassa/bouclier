// Lance commitlint sur le message de commit en cours, quel que soit son chemin.
//
// Dans un worktree, Git passe au crochet commit-msg le chemin absolu du message. Sous un
// dossier comme « VIBECODING HACKATON », Lefthook coupe ce chemin aux espaces, même entre
// guillemets. On recolle donc les morceaux ; si le fichier n'existe toujours pas, on demande
// son chemin à Git.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const joined = process.argv.slice(2).join(" ");
const file =
  joined && existsSync(joined)
    ? joined
    : execFileSync("git", ["rev-parse", "--git-path", "COMMIT_EDITMSG"], { encoding: "utf8" }).trim();

// Le chemin est cité pour le shell : il peut contenir des espaces, jamais de guillemets.
const result = spawnSync(`pnpm exec commitlint --edit "${file}"`, { shell: true, stdio: "inherit" });
process.exit(result.status ?? 1);
