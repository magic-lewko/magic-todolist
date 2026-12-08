// Builds apps-script/dist/: one Code.js for Apps Script and its manifest. deploy-script.ts runs it.
// Apps Script has no modules and calls only top-level functions, so the bundle is one IIFE (MTL)
// plus a top-level function for every entry point. DEPLOYMENT_ID goes into the code, so the links
// from the "Dom" menu always point at the deployed web app, never at the test address.
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SCRIPT_DIST = join(ROOT, "apps-script", "dist");
const ENTRY_POINTS = [
  "doPost",
  "onOpen",
  "onEdit",
  "setup",
  "showLinks",
  "showCalendarHelp",
  "replaceLinkPerson1",
  "replaceLinkPerson2",
];

export async function buildScript(deploymentId: string): Promise<void> {
  rmSync(SCRIPT_DIST, { recursive: true, force: true });
  mkdirSync(SCRIPT_DIST, { recursive: true });
  await build({
    entryPoints: [join(ROOT, "apps-script", "main.ts")],
    outfile: join(SCRIPT_DIST, "Code.js"),
    bundle: true,
    format: "iife",
    globalName: "MTL",
    platform: "neutral",
    target: "es2019",
    charset: "utf8",
    legalComments: "none",
    logLevel: "warning",
    define: { DEPLOYMENT_ID: JSON.stringify(deploymentId) },
    footer: {
      js: ENTRY_POINTS.map((name) => `function ${name}(e) { return MTL.${name}(e); }`).join("\n"),
    },
  });
  copyFileSync(join(ROOT, "apps-script", "appsscript.json"), join(SCRIPT_DIST, "appsscript.json"));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildScript("");
  console.log(`Built ${SCRIPT_DIST}`);
}
