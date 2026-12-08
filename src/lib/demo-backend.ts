import type { Backend, KeyValueStore } from "./backend.ts";
import { applyChange } from "./changes.ts";
import { today } from "./dates.ts";
import { demoSnapshot } from "./demo-data.ts";
import type { Change } from "./protocol.ts";
import type { IsoDate, Snapshot } from "./types.ts";

/**
 * The demo household. It lives under its own key and never sends anything anywhere, so it cannot
 * mix with real data. The sample dates follow today, so a new day (or a new data shape) starts a fresh demo.
 */
export const DEMO_KEY = "demo-snapshot";

/** Raise when Snapshot changes shape: an older saved demo is then made again instead of read. */
export const DEMO_SCHEMA = 1;

interface SavedDemo {
  schema: number;
  day: IsoDate;
  snapshot: Snapshot;
}

export class DemoBackend implements Backend {
  readonly kind = "demo";
  readonly #store: KeyValueStore;
  readonly #now: () => Date;

  constructor(store: KeyValueStore, now: () => Date = () => new Date()) {
    this.#store = store;
    this.#now = now;
  }

  async load(): Promise<Snapshot> {
    const day = today(this.#now());
    const saved = await this.#store.get<SavedDemo>(DEMO_KEY);
    if (saved?.schema === DEMO_SCHEMA && saved.day === day) return saved.snapshot;
    const snapshot = demoSnapshot(day);
    await this.#store.set(DEMO_KEY, { schema: DEMO_SCHEMA, day, snapshot } satisfies SavedDemo);
    return snapshot;
  }

  /** Changes stay on the phone: the demo never sends anything. */
  async apply(change: Change): Promise<Snapshot> {
    const snapshot = applyChange(await this.load(), change);
    const day = today(this.#now());
    await this.#store.set(DEMO_KEY, { schema: DEMO_SCHEMA, day, snapshot } satisfies SavedDemo);
    return snapshot;
  }
}
