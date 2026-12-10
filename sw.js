// Made by scripts/build.ts. Do not edit by hand.
const VERSION = 'a115b5aee9ed';
const FILES = ["./","./assets/index-BjA1-XAW.js","./assets/index-DlX6H6gj.css","./assets/recipes-BrPdnIMY.bin","./icon-180.png","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./index.html","./manifest.webmanifest"];
// Service worker template. scripts/build.ts writes dist/sw.js: the constants VERSION and FILES, then this text.
// The protocol comes from magic-mini-fiszki (build.mjs), where it already survived real updates on an iPhone:
// - Atomic install: every file is downloaded first, and only when all are ok do they go to the cache.
//   A missing file stops the install and the old version keeps working.
// - ?v= skips the GitHub Pages CDN cache, cache: 'reload' skips the HTTP cache.
// - The app always starts from the cache of its own version, so a slow network cannot hold up the start.
// - No skipWaiting on install: the new version waits until the user taps "Odśwież".
// - The origin magic-lewko.github.io is shared with other apps, so we touch only caches named "mtl-...".
const CACHE = "mtl-" + VERSION;

async function install() {
  const responses = await Promise.all(
    FILES.map(async (file) => {
      const address = file + (file.includes("?") ? "&" : "?") + "v=" + VERSION;
      const response = await fetch(new Request(address, { cache: "reload" }));
      if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
      return response;
    }),
  );
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(FILES.map((file, i) => cache.put(new Request(file), responses[i])));
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(install());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((n) => n.startsWith("mtl-") && n !== CACHE).map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const fromCache = (request) =>
  caches.open(CACHE).then((cache) => cache.match(request, { ignoreSearch: true }));

// Safari rejects a navigation answered with a response that has the redirect flag.
async function withoutRedirect(response) {
  if (!response.redirected) return response;
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fromCache("./index.html").then((response) =>
        response ? withoutRedirect(response) : fetch(request),
      ),
    );
    return;
  }
  event.respondWith(fromCache(request).then((response) => response || fetch(request)));
});

self.addEventListener("message", (event) => {
  if (event.data === "status") {
    const port = event.ports[0];
    event.waitUntil(
      caches
        .open(CACHE)
        .then((cache) =>
          Promise.all(FILES.map((file) => cache.match(file, { ignoreSearch: true }))),
        )
        .then((found) => {
          port?.postMessage({
            version: VERSION,
            files: FILES.length,
            saved: found.filter(Boolean).length,
          });
        }),
    );
  } else if (event.data === "update") {
    self.skipWaiting();
  }
});
