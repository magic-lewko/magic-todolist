// Stop hook for Claude Code (.claude/settings.json). When source files have changed, it runs the
// fast checks and, if they fail, sends the output back to Claude instead of letting it stop.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

function hookInput(): { stop_hook_active?: boolean } {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

if (hookInput().stop_hook_active) process.exit(0);

const watched =
  "src e2e scripts public index.html package.json vite.config.ts playwright.config.ts";
const changed = execSync(`git status --porcelain -- ${watched}`, { encoding: "utf8" }).trim();
if (!changed) process.exit(0);

try {
  execSync("pnpm -s check:fast", { stdio: "pipe", encoding: "utf8" });
} catch (error) {
  const { stdout = "", stderr = "" } = error as { stdout?: string; stderr?: string };
  process.stderr.write(`pnpm check:fast failed:\n${(stdout + stderr).slice(-4000)}`);
  process.exit(2);
}
