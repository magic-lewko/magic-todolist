/**
 * Talks to the service worker made by scripts/build.ts. A new version installs in the background
 * and waits; the app shows the update bar and switches only when the user taps "Odśwież".
 */

let registration: ServiceWorkerRegistration | undefined;

function watch(worker: ServiceWorker | null, onUpdateReady: () => void): void {
  if (!worker) return;
  const check = () => {
    if (worker.state === "installed" && navigator.serviceWorker.controller) onUpdateReady();
  };
  check();
  worker.addEventListener("statechange", check);
}

export async function registerServiceWorker(onUpdateReady: () => void): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const current = await navigator.serviceWorker.register("./sw.js");
  registration = current;
  if (current.waiting && navigator.serviceWorker.controller) onUpdateReady();
  watch(current.installing, onUpdateReady);
  current.addEventListener("updatefound", () => watch(current.installing, onUpdateReady));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void current.update();
  });
}

export function applyUpdate(): void {
  const waiting = registration?.waiting;
  if (!waiting) {
    location.reload();
    return;
  }
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  waiting.postMessage("update");
}
