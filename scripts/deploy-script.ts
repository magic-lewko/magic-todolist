// Builds the Apps Script bundle and deploys it under the same web app address. Run: pnpm script:deploy
// Needs `pnpm exec clasp login` once (the private Google account) and the Apps Script API turned on.
// The first run creates the "Dom" sheet with its script and remembers the ids in files ignored by git:
// .clasp.json (script id) and apps-script/deployment.local.json (web app id). Never commit them.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildScript } from "./build-script.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLASP_JSON = join(ROOT, ".clasp.json");
const DEPLOYMENT_FILE = join(ROOT, "apps-script", "deployment.local.json");

function clasp(args: string[]): string {
  const result = spawnSync("pnpm", ["exec", "clasp", ...args], {
    cwd: ROOT,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  if (result.status !== 0) throw new Error(`clasp ${args[0]} failed:\n${output}`);
  return output;
}

function savedDeployment(): string {
  if (!existsSync(DEPLOYMENT_FILE)) return "";
  return String(JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8")).deploymentId ?? "");
}

const label = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");

if (!existsSync(CLASP_JSON)) {
  await buildScript("");
  clasp(["create-script", "--type", "sheets", "--title", "Dom", "--rootDir", "apps-script/dist"]);
  console.log("Created the Google sheet Dom with its script.");
}

let deploymentId = savedDeployment();
await buildScript(deploymentId);
clasp(["push", "--force"]);

if (!deploymentId) {
  const output = clasp(["create-deployment", "--description", `first-${label}`]);
  deploymentId = /AKfy[\w-]+/.exec(output)?.[0] ?? "";
  if (!deploymentId) throw new Error(`No deployment id in the clasp output:\n${output}`);
  writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify({ deploymentId }, null, 2)}\n`);
  await buildScript(deploymentId);
  clasp(["push", "--force"]);
}

clasp(["create-deployment", "--deploymentId", deploymentId, "--description", `app-${label}`]);
console.log("Script deployed. The web app address did not change.");
