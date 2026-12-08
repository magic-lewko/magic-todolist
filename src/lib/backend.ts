import type { Snapshot } from "./types.ts";

/** Where the household data comes from: the demo on the phone now, the sheet script from T2. */
export interface Backend {
  readonly kind: "demo" | "sheet";
  load(): Promise<Snapshot>;
}

/** Storage on the phone. IndexedDB in the app, a Map in tests. */
export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
}
