// Stops the build when the app refers to a file that is not in dist/ or that lives outside the app.
// Such a file would break the start without network only on the phone. From magic-mini-fiszki/build.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = /^\/magic-todolist\//;
const REQUIRED = [
  "index.html",
  "manifest.webmanifest",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
];

export function checkReferences(dist: string, names: string[]): void {
  const missing = REQUIRED.filter((name) => !names.includes(name)).map((name) => `missing ${name}`);
  const check = (from: string, target: string) => {
    const clean = target.replace(BASE, "").replace(/^\.\//, "").split(/[?#]/)[0];
    if (clean && !names.includes(clean)) missing.push(`${from} -> ${target}`);
  };

  const html = readFileSync(join(dist, "index.html"), "utf8");
  for (const [, target] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (/^(https?:)?\/\//.test(target)) {
      missing.push(`index.html -> ${target} (a file from outside the app does not work offline)`);
    } else check("index.html", target);
  }
  if (!/<script type="module"[^>]*src="[^"]+\.js"/.test(html))
    missing.push("index.html -> no app module");

  const manifest = JSON.parse(readFileSync(join(dist, "manifest.webmanifest"), "utf8"));
  for (const icon of manifest.icons ?? []) check("manifest.webmanifest", icon.src);

  for (const name of names.filter((file) => /\.(js|css)$/.test(file))) {
    const content = readFileSync(join(dist, name), "utf8");
    for (const [, target] of content.matchAll(/["'(](\/magic-todolist\/[^"')]+)["')]/g)) {
      check(name, target);
    }
  }
  if (missing.length)
    throw new Error(`References to files that are not in dist/:\n${missing.join("\n")}`);
}
