import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "./backend.ts";
import { DEMO_KEY, DEMO_SCHEMA, DemoBackend } from "./demo-backend.ts";
import { demoSnapshot } from "./demo-data.ts";
import { choresDueBy, eventsOn, itemsToBuy, openTasks, tasksDueBy } from "./summary.ts";

function memoryStore(): KeyValueStore & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return {
    data,
    get: async <T>(key: string) => data.get(key) as T | undefined,
    set: async (key, value) => {
      data.set(key, value);
    },
    delete: async (key) => {
      data.delete(key);
    },
  };
}

describe("demo data", () => {
  const day = "2026-12-08";
  const snapshot = demoSnapshot(day);

  it("gives the numbers shown in the screen headers", () => {
    expect(tasksDueBy(snapshot, day)).toBe(3);
    expect(openTasks(snapshot)).toBe(9);
    expect(itemsToBuy(snapshot)).toBe(7);
    expect(choresDueBy(snapshot, day)).toBe(2);
    expect(eventsOn(snapshot, day)).toBe(5);
  });

  it("follows the given day", () => {
    const later = demoSnapshot("2027-01-15");
    expect(tasksDueBy(later, "2027-01-15")).toBe(3);
    expect(later.tasks[1].due).toBe("2027-01-15");
  });
});

describe("DemoBackend", () => {
  it("keeps the demo under its own key and reuses it the same day", async () => {
    const store = memoryStore();
    const backend = new DemoBackend(store, () => new Date(2026, 11, 8, 10));
    const first = await backend.load();
    first.shopping[0].bought = true;
    await store.set(DEMO_KEY, { schema: DEMO_SCHEMA, day: "2026-12-08", snapshot: first });
    const second = await backend.load();
    expect([...store.data.keys()]).toEqual([DEMO_KEY]);
    expect(second.shopping[0].bought).toBe(true);
  });

  it("starts a fresh demo on a new day", async () => {
    const store = memoryStore();
    let now = new Date(2026, 11, 8, 23);
    const backend = new DemoBackend(store, () => now);
    await backend.load();
    now = new Date(2026, 11, 9, 7);
    const next = await backend.load();
    expect(next.tasks[1].due).toBe("2026-12-09");
  });

  it("makes the demo again when the saved one has an older shape", async () => {
    const store = memoryStore();
    const backend = new DemoBackend(store, () => new Date(2026, 11, 8, 10));
    const old = { day: "2026-12-08", snapshot: { tasks: [] } };
    await store.set(DEMO_KEY, old);
    const loaded = await backend.load();
    expect(loaded.tasks).toHaveLength(10);
    expect(store.data.get(DEMO_KEY)).toMatchObject({ schema: DEMO_SCHEMA });
  });
});
