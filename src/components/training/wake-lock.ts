/**
 * Keeps the screen on while a workout runs: a phone that locks between sets costs a code and a tap
 * every time. The browser lets go when the page is hidden, so it is taken back on return. Phones
 * without the Wake Lock API simply lock as usual.
 */
export function keepScreenOn(): () => void {
  if (!("wakeLock" in navigator)) return () => undefined;
  let lock: WakeLockSentinel | null = null;
  let gone = false;
  const take = async () => {
    if (document.visibilityState !== "visible") return;
    try {
      lock = await navigator.wakeLock.request("screen");
      if (gone) void lock.release();
    } catch {
      lock = null;
    }
  };
  void take();
  document.addEventListener("visibilitychange", take);
  return () => {
    gone = true;
    document.removeEventListener("visibilitychange", take);
    void lock?.release();
  };
}
