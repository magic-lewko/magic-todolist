import { describe, expect, it } from "vitest";
import type { ApplyResult, Change } from "../src/lib/protocol.ts";
import type { Snapshot } from "../src/lib/types.ts";
import { handle } from "./core.ts";
import { renamePerson } from "./rename.ts";
import { TAB } from "./schema.ts";
import { emptyHousehold, KEY_P1, KEY_P2, memoryServices } from "./test-kit.ts";

const AT = "2026-12-09T09:30:00.000Z";

function household() {
  const tabs = emptyHousehold();
  tabs[TAB.expenses].push(["", "8.12.2026", "12.5", "Jedzenie", "Piekarnia", "Ania", ""]);
  return memoryServices(tabs, () => new Date(AT));
}

type Services = ReturnType<typeof household>;

function call(services: Services, body: object, key = KEY_P1) {
  return JSON.parse(handle(JSON.stringify({ v: 1, key, ...body }), services));
}

const apply = (services: Services, changes: Change[], key = KEY_P1) =>
  call(services, { action: "apply", changes }, key).data as ApplyResult;

const create = (id: string, values: Record<string, unknown>) =>
  ({
    id,
    table: "expenses",
    rowId: `w-${id}`,
    action: "create",
    values,
    at: AT,
  }) as Change;

describe("the Wydatki tab", () => {
  it("reads a row typed by hand and gives it an id", () => {
    const services = household();
    const snapshot = call(services, { action: "load" }).data as Snapshot;
    expect(snapshot.expenses).toEqual([
      {
        id: expect.stringMatching(/^w-/),
        date: "2026-12-08",
        amount: 1250,
        category: "Jedzenie",
        note: "Piekarnia",
        paidBy: "p2",
        addedBy: "",
      },
    ]);
  });

  it("writes an expense from the phone the way people type it", () => {
    const services = household();
    const values = {
      date: "2026-12-09",
      amount: 4590,
      category: "Zdrowie",
      note: "Apteka",
      paidBy: "p1",
    };
    const result = apply(services, [create("z-1", values)], KEY_P2);
    expect(result.applied).toEqual(["z-1"]);
    expect(services.book.dump(TAB.expenses).at(-1)).toEqual([
      "w-z-1",
      "2026-12-09",
      "45,90",
      "Zdrowie",
      "Apteka",
      "Mateusz",
      "Ania",
    ]);
    expect(result.snapshot.expenses.at(-1)).toMatchObject({ amount: 4590, addedBy: "p2" });
  });

  it("skips an amount that is not whole grosze above zero", () => {
    const services = household();
    const bad = [0, -100, 12.5, "45"].map((amount, index) =>
      create(`z-${index}`, { date: "2026-12-09", amount, category: "Dom", note: "", paidBy: "p1" }),
    );
    expect(apply(services, bad).skipped).toEqual(["z-0", "z-1", "z-2", "z-3"]);
    expect(services.book.dump(TAB.expenses)).toHaveLength(2);
  });

  it("keeps the payer when a name changes in Ustawienia", () => {
    const services = household();
    renamePerson(services.book, { from: "Ania", to: "Anna" });
    expect(services.book.dump(TAB.expenses)[1][5]).toBe("Anna");
  });
});

describe("the budget row in Ustawienia", () => {
  it("saves new limits and sends them back", () => {
    const services = household();
    const change: Change = {
      id: "z-9",
      table: "settings",
      rowId: "budget",
      action: "update",
      values: { budget: "Jedzenie 2500, Wakacje" },
      from: {},
      at: AT,
    };
    const result = apply(services, [change]);
    expect(result.applied).toEqual(["z-9"]);
    const row = services.book.dump(TAB.settings).find((cells) => cells[0] === "budzet");
    expect(row?.[1]).toBe("Jedzenie 2500, Wakacje");
    expect(result.snapshot.household.budget).toEqual([
      { category: "Jedzenie", limit: 250_000 },
      { category: "Wakacje", limit: 0 },
    ]);
  });

  it("refuses a setting the app does not change", () => {
    const services = household();
    const change: Change = {
      id: "z-8",
      table: "settings",
      rowId: "constructor",
      action: "update",
      values: { budget: "x" },
      from: {},
      at: AT,
    };
    expect(apply(services, [change]).skipped).toEqual(["z-8"]);
  });
});
