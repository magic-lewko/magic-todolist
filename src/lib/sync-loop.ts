/**
 * When to sync with the sheet: at the start, when the app comes back to the screen, when the
 * network comes back, every 2 minutes while it is open, and sooner after a failed try.
 */

export const REFRESH_MS = 120_000;
export const RETRY_MS = [5_000, 15_000, 60_000];

export interface SyncLoop {
  now(): void;
  stop(): void;
}

export function startSyncLoop(sync: () => Promise<boolean>): SyncLoop {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failures = 0;
  let running = false;
  let again = false;
  let stopped = false;

  const schedule = (ms: number) => {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(run, ms);
  };

  async function run(): Promise<void> {
    if (stopped) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    const retry = await sync().catch(() => true);
    running = false;
    failures = retry ? failures + 1 : 0;
    schedule(retry ? RETRY_MS[Math.min(failures, RETRY_MS.length) - 1] : REFRESH_MS);
    if (again) {
      again = false;
      void run();
    }
  }

  const now = () => {
    failures = 0;
    void run();
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") now();
  };
  window.addEventListener("online", now);
  document.addEventListener("visibilitychange", onVisible);
  void run();

  return {
    now,
    stop() {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("online", now);
      document.removeEventListener("visibilitychange", onVisible);
    },
  };
}
