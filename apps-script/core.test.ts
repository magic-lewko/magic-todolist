import { describe, expect, it } from "vitest";
import type { ApplyResult, Change, UpdateChange } from "../src/lib/protocol.ts";
import type { Snapshot } from "../src/lib/types.ts";
import { handle } from "./core.ts";
import { TAB } from "./schema.ts";
import { emptyHousehold, KEY_P1, KEY_P2, memoryServices } from "./test-kit.ts";
import type { Raw } from "./workbook.ts";

const AT = "2026-12-08T09:30:00.000Z";

function household(tasks: Raw[][] = []) {
  const tabs = emptyHousehold();
  tabs[TAB.tasks].push(...tasks);
  return memoryServices(tabs, () => new Date(AT));
}

const task = (id: string, title: string, status = "do zrobienia"): Raw[] => [
  id,
  title,
  "Mateusz",
  "2026-12-08",
  "",
  status,
  "",
  "Ania",
  "2026-12-07 20:00",
];

function call(services: ReturnType<typeof household>, body: object) {
  return JSON.parse(handle(JSON.stringify({ v: 1, ...body }), services));
}

const load = (services: ReturnType<typeof household>, key = KEY_P1) =>
  call(services, { key, action: "load" });

function apply(services: ReturnType<typeof household>, changes: Change[], key = KEY_P1) {
  return call(services, { key, action: "apply", changes }) as { ok: boolean; data: ApplyResult };
}

const tick = (id: string, done: boolean, rowId = "t-1"): UpdateChange => ({
  id,
  table: "tasks",
  rowId,
  action: "update",
  values: { done },
  from: { done: !done },
  at: AT,
});

const historyRows = (services: ReturnType<typeof household>) =>
  services.book.dump(TAB.history).slice(1);

describe("keys", () => {
  it("refuses a missing or wrong key with our JSON", () => {
    const services = household();
    expect(load(services, "")).toEqual({ v: 1, ok: false, error: "bad-key" });
    expect(load(services, "c".repeat(64))).toEqual({ v: 1, ok: false, error: "bad-key" });
  });

  it("tells who is asking from the key", () => {
    const services = household();
    expect((load(services).data as Snapshot).me).toBe("p1");
    expect((load(services, KEY_P2).data as Snapshot).me).toBe("p2");
  });

  it("answers bad-request to anything that is not our request", () => {
    const services = household();
    expect(JSON.parse(handle("<html>", services))).toEqual({
      v: 1,
      ok: false,
      error: "bad-request",
    });
    expect(call(services, { v: 2, key: KEY_P1, action: "load" }).error).toBe("bad-request");
  });

  it("answers busy when another call holds the lock", () => {
    const services = household();
    services.busy = true;
    expect(load(services).error).toBe("busy");
  });
});

describe("load", () => {
  it("reads the people and the tasks", () => {
    const data = load(household([task("t-1", "Kran")])).data as Snapshot;
    expect(data.household.people).toEqual([
      { id: "p1", name: "Mateusz" },
      { id: "p2", name: "Ania" },
    ]);
    expect(data.tasks[0]).toMatchObject({ id: "t-1", title: "Kran", who: "p1", done: false });
    expect(data.tasks[0]).toMatchObject({ due: "2026-12-08", changedBy: "p2" });
  });

  it("gives an id to a row typed by hand and writes it into the sheet", () => {
    const services = household([["", "Wynieść choinkę", "razem", "", "", "", "", "", ""]]);
    const data = load(services).data as Snapshot;
    expect(data.tasks[0]).toMatchObject({ id: "t-auto1", title: "Wynieść choinkę", who: "both" });
    expect(services.book.dump(TAB.tasks)[1][0]).toBe("t-auto1");
    expect((load(services).data as Snapshot).tasks[0].id).toBe("t-auto1");
  });

  it("gives a new id to a row copied with its id, so a tick changes one row", () => {
    const services = household([task("t-1", "Kran"), task("t-1", "Kran (kopia)")]);
    const data = load(services).data as Snapshot;
    expect(data.tasks.map((item) => item.id)).toEqual(["t-1", "t-auto1"]);
    apply(services, [tick("z-1", true)]);
    const rows = services.book.dump(TAB.tasks).slice(1);
    expect(rows.map((row) => [row[0], row[5]])).toEqual([
      ["t-1", "zrobione"],
      ["t-auto1", "do zrobienia"],
    ]);
  });

  it("stops only the old link of one person when a new link is made", () => {
    const services = household([task("t-1", "Kran")]);
    const newKey = "e".repeat(64);
    services.keys = () => ({ p1: newKey, p2: KEY_P2 });
    expect(load(services, KEY_P1)).toEqual({ v: 1, ok: false, error: "bad-key" });
    expect((load(services, newKey).data as Snapshot).me).toBe("p1");
    expect((load(services, KEY_P2).data as Snapshot).me).toBe("p2");
  });

  it("keeps reading when a cell makes no sense", () => {
    const row = ["t-2", "Rachunek", "Zosia", "8.12", "25:00", "?", "", "", ""];
    const data = load(household([row, task("t-3", "Kran")])).data as Snapshot;
    expect(data.tasks).toHaveLength(2);
    expect(data.tasks[0]).toMatchObject({ who: "both", due: null, time: null, done: false });
  });

  it("reads dates typed the Polish way and real date cells", () => {
    const typed = ["t-4", "A", "", "9.12.2026", "9:05", "", "", "", ""];
    const cell = ["t-5", "B", "", new Date(2026, 11, 10), "", "", "", "", ""];
    const data = load(household([typed, cell])).data as Snapshot;
    expect(data.tasks.map((item) => [item.due, item.time])).toEqual([
      ["2026-12-09", "09:05"],
      ["2026-12-10", null],
    ]);
  });
});

describe("apply", () => {
  it("ticks a task, stamps who and when, and logs it", () => {
    const services = household([task("t-1", "Kran")]);
    const result = apply(services, [tick("c-1", true)]);
    expect(result.data.applied).toEqual(["c-1"]);
    expect(result.data.snapshot.tasks[0].done).toBe(true);
    const row = services.book.dump(TAB.tasks)[1];
    expect(row[5]).toBe("zrobione");
    expect(row[7]).toBe("Mateusz");
    expect(row[8]).toMatch(/^2026-12-08 \d{2}:30$/);
    expect(historyRows(services)).toEqual([
      [row[8], "Mateusz", "zrobione", "Zadania", "t-1", "c-1", "status"],
    ]);
  });

  it("does not apply the same change twice", () => {
    const services = household([task("t-1", "Kran")]);
    apply(services, [tick("c-1", true)]);
    apply(services, [tick("c-2", false)], KEY_P2);
    const again = apply(services, [tick("c-1", true)]);
    expect(again.data.applied).toEqual(["c-1"]);
    expect(again.data.snapshot.tasks[0].done).toBe(false);
    expect(historyRows(services)).toHaveLength(2);
  });

  it("keeps the newer change of the other person when a late change arrives", () => {
    const services = household([task("t-1", "Kran", "zrobione")]);
    const late: UpdateChange = {
      ...tick("c-9", true),
      values: { title: "Kran w kuchni" },
      from: { title: "Kran" },
    };
    apply(services, [{ ...late, values: { title: "Kran pilnie" }, id: "c-8" }], KEY_P2);
    const result = apply(services, [late]);
    expect(result.data.conflicts).toEqual(["c-9"]);
    expect(services.book.dump(TAB.tasks)[1][1]).toBe("Kran pilnie");
    expect(historyRows(services)[1][2]).toBe("konflikt: zmieniono: tytul");
  });

  it("does not let an older change undo a newer one when the field went back", () => {
    const services = household([task("t-1", "Kran")]);
    const at = (minute: string) => `2026-12-08T09:${minute}:00.000Z`;
    apply(services, [{ ...tick("c-1", true), at: at("05") }], KEY_P2);
    apply(services, [{ ...tick("c-2", false), at: at("10") }], KEY_P2);
    const late = apply(services, [{ ...tick("c-3", true), at: at("00") }]);
    expect(late.data.conflicts).toEqual(["c-3"]);
    expect(late.data.snapshot.tasks[0].done).toBe(false);
  });

  it("treats a change that is already in the sheet as applied", () => {
    const services = household([task("t-1", "Kran", "zrobione")]);
    expect(apply(services, [tick("c-1", true)]).data.applied).toEqual(["c-1"]);
  });

  it("skips a change it cannot apply and goes on with the rest", () => {
    const services = household([task("t-1", "Kran")]);
    const missing = tick("c-1", true, "t-404");
    const badDate: UpdateChange = {
      ...tick("c-2", true),
      values: { due: "jutro" },
      from: { due: null },
    };
    const readOnly: UpdateChange = { ...tick("c-3", true), values: { changedBy: "p2" }, from: {} };
    const result = apply(services, [
      missing,
      badDate,
      readOnly,
      tick("c-4", true),
      { id: 5 } as never,
    ]);
    expect(result.data.skipped).toEqual(["c-1", "c-2", "c-3", "5"]);
    expect(result.data.applied).toEqual(["c-4"]);
  });

  it("creates and deletes rows", () => {
    const services = household();
    const values = {
      title: "=2+2",
      who: "both",
      due: null,
      time: null,
      done: false,
      inCalendar: false,
    };
    const create: Change = {
      id: "c-1",
      table: "tasks",
      rowId: "t-new",
      action: "create",
      values,
      at: AT,
    };
    expect(apply(services, [create, create]).data.snapshot.tasks).toHaveLength(1);
    expect(services.book.dump(TAB.tasks)[1].slice(0, 3)).toEqual(["t-new", "=2+2", "razem"]);
    const remove: Change = { id: "c-2", table: "tasks", rowId: "t-new", action: "delete", at: AT };
    expect(apply(services, [remove]).data.snapshot.tasks).toEqual([]);
    expect(historyRows(services).map((row) => row[2])).toEqual(["dodano", "usunięto"]);
  });
});
