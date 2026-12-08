// Builds the Apps Script bundle and deploys it under the same web app address. Run: pnpm script:deploy
// `pnpm script:push` (--push-only) only builds and pushes the code: the menu of the sheet runs it at
// once, while the phones keep the deployed version until the next script:deploy. Use it when the
// new code needs a new permission: push, run "Przygotuj arkusz" and agree, then script:deploy.
// Needs `pnpm exec clasp login` once (the private Google account) and the Apps Script API turned on.
// The first run creates the "Dom" sheet with its script and remembers the ids in files ignored by git:
// .clasp.json (script id) and apps-script/deployment.local.json (web app id). Never commit or print them.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildScript } from "./build-script.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLASP_JSON = join(ROOT, ".clasp.json");
const DEPLOYMENT_FILE = join(ROOT, "apps-script", "deployment.local.json");
const PUSH_ONLY = process.argv.includes("--push-only");

function savedScriptId(): string {
  if (!existsSync(CLASP_JSON)) return "";
  return String(JSON.parse(readFileSync(CLASP_JSON, "utf8")).scriptId ?? "");
}

function savedDeployment(): string {
  if (!existsSync(DEPLOYMENT_FILE)) return "";
  return String(JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8")).deploymentId ?? "");
}

/** clasp prints ids in its errors; they stay on this computer. */
function hideIds(text: string): string {
  const scriptId = savedScriptId();
  const hidden = text.replace(/AKfy[\w-]+/g, "<deployment id>");
  return scriptId ? hidden.split(scriptId).join("<script id>") : hidden;
}

function clasp(args: string[]): string {
  const result = spawnSync("pnpm", ["exec", "clasp", ...args], {
    cwd: ROOT,
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  if (result.status !== 0) throw new Error(`clasp ${args[0]} failed:\n${hideIds(output)}`);
  return output;
}

const label = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");

async function pushOnly(): Promise<void> {
  if (!existsSync(CLASP_JSON)) {
    throw new Error("No .clasp.json yet: run pnpm script:deploy once to create the sheet.");
  }
  await buildScript(savedDeployment());
  clasp(["push", "--force"]);
  console.log("Script code pushed. The phones use the old version until pnpm script:deploy.");
}

async function deploy(): Promise<void> {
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
    if (!deploymentId) throw new Error(`No deployment id in the clasp output:\n${hideIds(output)}`);
    writeFileSync(DEPLOYMENT_FILE, `${JSON.stringify({ deploymentId }, null, 2)}\n`);
    await buildScript(deploymentId);
    clasp(["push", "--force"]);
  }

  clasp(["create-deployment", "--deploymentId", deploymentId, "--description", `app-${label}`]);
  console.log("Script deployed. The web app address did not change.");
}

await (PUSH_ONLY ? pushOnly() : deploy());
