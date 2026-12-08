import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REFRESH_MS, RETRY_MS, startSyncLoop } from "./sync-loop.ts";

const page = Object.assign(new EventTarget(), { visibilityState: "visible" });

function counter(results: boolean[] = []) {
  const sync = vi.fn(async () => results.shift() ?? false);
  return sync;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("document", page);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("startSyncLoop", () => {
  it("syncs at the start and then every 2 minutes", async () => {
    const sync = counter();
    const loop = startSyncLoop(sync);
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(REFRESH_MS);
    expect(sync).toHaveBeenCalledTimes(2);
    loop.stop();
  });

  it("tries again sooner after a failure, slower each time", async () => {
    const sync = counter([true, true, true, true]);
    const loop = startSyncLoop(sync);
    await vi.advanceTimersByTimeAsync(0);
    for (const [index, wait] of [...RETRY_MS, RETRY_MS[2]].entries()) {
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(sync).toHaveBeenCalledTimes(index + 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(sync).toHaveBeenCalledTimes(index + 2);
    }
    loop.stop();
  });

  it("syncs when the network comes back and when the app is back on the screen", async () => {
    const sync = counter();
    const loop = startSyncLoop(sync);
    await vi.advanceTimersByTimeAsync(0);
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);
    page.visibilityState = "hidden";
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).toHaveBeenCalledTimes(2);
    page.visibilityState = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).toHaveBeenCalledTimes(3);
    loop.stop();
  });

  it("runs once more after a sync in progress instead of running two at once", async () => {
    let finish = () => {};
    let running = 0;
    let most = 0;
    const sync = vi.fn(async () => {
      running += 1;
      most = Math.max(most, running);
      await new Promise<void>((resolve) => (finish = resolve));
      running -= 1;
      return false;
    });
    const loop = startSyncLoop(sync);
    loop.now();
    loop.now();
    finish();
    await vi.advanceTimersByTimeAsync(0);
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(sync).toHaveBeenCalledTimes(2);
    expect(most).toBe(1);
    loop.stop();
  });

  it("does nothing after stop", async () => {
    const sync = counter();
    const loop = startSyncLoop(sync);
    await vi.advanceTimersByTimeAsync(0);
    loop.stop();
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(REFRESH_MS * 2);
    expect(sync).toHaveBeenCalledTimes(1);
  });
});
