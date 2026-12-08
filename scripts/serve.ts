// Serves dist/ the way GitHub Pages does: under /magic-todolist/, files read from disk on every
// request, no server cache. Used by "pnpm start" and by the Playwright tests.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const BASE = "/magic-todolist/";
const PORT = Number(process.env.PORT ?? 4310);
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

function fileFor(pathname: string): string | null {
  if (!pathname.startsWith(BASE)) return null;
  const relativePath = decodeURIComponent(pathname.slice(BASE.length)) || "index.html";
  const path = normalize(join(DIST, relativePath));
  if (!path.startsWith(DIST + sep)) return null;
  if (existsSync(path) && statSync(path).isDirectory()) return join(path, "index.html");
  return existsSync(path) ? path : null;
}

createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  if (pathname === "/") {
    response.writeHead(302, { Location: BASE }).end();
    return;
  }
  const file = fileFor(pathname);
  if (!file) {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  createReadStream(file).pipe(response);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`http://127.0.0.1:${PORT}${BASE}`);
});
