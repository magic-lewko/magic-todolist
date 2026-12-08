/**
 * One sync at a time, also across two open windows of the app (Web Locks are shared by the origin).
 * Older browsers without Web Locks get a lock inside this window only.
 */

export type Locker = <T>(work: () => Promise<T>) => Promise<T>;

export function webLock(name: string): Locker {
  let chain: Promise<unknown> = Promise.resolve();
  return <T>(work: () => Promise<T>): Promise<T> => {
    if (globalThis.navigator?.locks) return navigator.locks.request(name, work);
    const run = chain.then(work, work);
    chain = run.catch(() => undefined);
    return run;
  };
}
