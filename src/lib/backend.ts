import type { Change } from "./protocol.ts";
import type { Snapshot } from "./types.ts";

/** The demo household on the phone. The sheet has its own engine with a queue (sheet-sync.ts). */
export interface Backend {
  readonly kind: "demo" | "sheet";
  load(): Promise<Snapshot>;
  apply(change: Change): Promise<Snapshot>;
}

/** Storage on the phone. IndexedDB in the app, a Map in tests. */
export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
}
