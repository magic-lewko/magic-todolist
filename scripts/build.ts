// Builds dist/: Vite makes the app, then this script adds dist/sw.js with the full list of files.
// VERSION is the start of a sha256 of the worker template and of every file, so any change gives
// a new cache and the update bar on the phone. Run: pnpm build
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { checkReferences } from "./check-references.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const TEMPLATE = join(ROOT, "scripts", "sw-template.js");
const NOT_CACHED = new Set(["sw.js", ".nojekyll"]);

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listFiles(path);
    return [relative(DIST, path).split(sep).join("/")];
  });
}

if (existsSync(join(ROOT, "public", "sw.js"))) {
  throw new Error("public/sw.js collides with the file made by the build");
}

await build({ root: ROOT, logLevel: "warn" });
writeFileSync(join(DIST, ".nojekyll"), "");

const files = listFiles(DIST)
  .filter((name) => !NOT_CACHED.has(name))
  .sort();
checkReferences(DIST, files);
const template = readFileSync(TEMPLATE, "utf8");
const hash = createHash("sha256").update(template);
for (const name of files) hash.update(`${name}\0`).update(readFileSync(join(DIST, name)));
const version = hash.digest("hex").slice(0, 12);
const cached = ["./", ...files.map((name) => `./${name}`)];

writeFileSync(
  join(DIST, "sw.js"),
  [
    "// Made by scripts/build.ts. Do not edit by hand.",
    `const VERSION = '${version}';`,
    `const FILES = ${JSON.stringify(cached)};`,
    template,
  ].join("\n"),
);
console.log(`Built version ${version}: ${cached.length} files in the service worker cache`);
