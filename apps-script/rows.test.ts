import { describe, expect, it } from "vitest";
import {
  choreDone,
  clearBought,
  createRow,
  deleteRow,
  deleteShopItem,
  deleteTask,
  toggleBought,
  updateRow,
} from "../src/lib/actions.ts";
import type { UpdateChange } from "../src/lib/protocol.ts";
import { TAB } from "./schema.ts";
import { apply, cell, history, household, load, rows, stamp } from "./test-calls.ts";
import { KEY_P2 } from "./test-kit.ts";

const vacuum = ["c-1", "Odkurzanie", 7, "2026-12-01", "Mateusz", "Ania", ""];

function update(change: UpdateChange | null): UpdateChange {
  if (!change) throw new Error("nothing changes");
  return change;
}

describe("chores: the termin column", () => {
  it("is the last time plus the days, as text, and empty when never done", () => {
    const services = household();
    apply(services, [
      createRow(
        "chores",
        "c-1",
        { name: "Okna", everyDays: 14, lastDone: "2026-12-01", lastBy: "p1", nextTurn: "p2" },
        stamp(),
      ),
      createRow(
        "chores",
        "c-2",
        { name: "Piekarnik", everyDays: 30, lastDone: null, lastBy: null, nextTurn: "p1" },
        stamp(),
      ),
    ]);
    expect(cell(services, TAB.chores, "c-1", "termin")).toBe("2026-12-15");
    expect(cell(services, TAB.chores, "c-2", "termin")).toBe("");
  });

  it("moves when the chore is done or its days change, and not for a new name", () => {
    const services = household({ [TAB.chores]: [vacuum] });
    const chore = () => load(services).chores[0];
    apply(services, [update(choreDone(chore(), load(services), "2026-12-08", stamp()))]);
    expect(cell(services, TAB.chores, "c-1", "termin")).toBe("2026-12-15");
    expect(cell(services, TAB.chores, "c-1", "nastepna_kolej")).toBe("Ania");
    apply(services, [update(updateRow("chores", chore(), { everyDays: 3 }, stamp(1)))]);
    expect(cell(services, TAB.chores, "c-1", "termin")).toBe("2026-12-11");
    services.book.tab(TAB.chores)?.setCell(0, 6, "ręcznie");
    apply(services, [
      update(updateRow("chores", chore(), { name: "Odkurzanie salonu" }, stamp(2))),
    ]);
    expect(cell(services, TAB.chores, "c-1", "termin")).toBe("ręcznie");
  });
});

describe("delete with the values the phone saw", () => {
  const milk = ["s-1", "Mleko", "", "Nabiał", "tak", "Ania"];

  it("deletes a row that still has them", () => {
    const services = household({ [TAB.shopping]: [milk] });
    const result = apply(services, clearBought(load(services).shopping, stamp));
    expect(result.applied).toHaveLength(1);
    expect(rows(services, TAB.shopping)).toEqual([]);
  });

  it("keeps a row the other person changed meanwhile", () => {
    const services = household({ [TAB.shopping]: [milk] });
    const seen = load(services).shopping;
    apply(services, [toggleBought(seen[0], stamp(-5))], KEY_P2);
    const result = apply(
      services,
      clearBought(seen, () => stamp(-10)),
    );
    expect(result.conflicts).toHaveLength(1);
    expect(rows(services, TAB.shopping)).toHaveLength(1);
    expect(history(services)).toEqual(["odznaczone", "konflikt: usunięto"]);
  });

  it("keeps a row changed after the delete was made, even when it is back to the same value", () => {
    const services = household({ [TAB.shopping]: [milk] });
    const seen = load(services).shopping;
    apply(services, [toggleBought(seen[0], stamp(1))], KEY_P2);
    apply(services, [toggleBought(load(services).shopping[0], stamp(2))], KEY_P2);
    expect(apply(services, clearBought(seen, stamp)).conflicts).toHaveLength(1);
  });

  it("deletes without a check when no values come", () => {
    const services = household({ [TAB.shopping]: [["s-1", "Mleko", "", "Nabiał", "nie", "Ania"]] });
    expect(apply(services, [deleteRow("shopping", "s-1", stamp())]).applied).toHaveLength(1);
  });
});

describe("deleting a task or a product", () => {
  const parcel = ["t-1", "Odebrać paczkę", "Mateusz", "2026-12-09", "", "do zrobienia", "", "", ""];
  const bread = ["s-1", "Chleb", "", "Pieczywo", "nie", "Ania"];

  it("keeps the row when the other person changed it after the delete was made", () => {
    const services = household({ [TAB.tasks]: [parcel], [TAB.shopping]: [bread] });
    const seen = load(services);
    const later = load(services, KEY_P2);
    apply(services, [update(updateRow("tasks", later.tasks[0], { who: "p2" }, stamp(2)))], KEY_P2);
    apply(
      services,
      [update(updateRow("shopping", later.shopping[0], { quantity: "2 szt." }, stamp(2)))],
      KEY_P2,
    );
    const result = apply(services, [
      deleteTask(seen.tasks[0], stamp(1)),
      deleteShopItem(seen.shopping[0], stamp(1)),
    ]);
    expect(result.conflicts).toHaveLength(2);
    expect(rows(services, TAB.tasks)).toHaveLength(1);
    expect(rows(services, TAB.shopping)).toHaveLength(1);
  });

  it("deletes the row nobody changed since", () => {
    const services = household({ [TAB.tasks]: [parcel], [TAB.shopping]: [bread] });
    const seen = load(services);
    const result = apply(services, [
      deleteTask(seen.tasks[0], stamp(1)),
      deleteShopItem(seen.shopping[0], stamp(1)),
    ]);
    expect(result.applied).toHaveLength(2);
    expect(rows(services, TAB.tasks)).toEqual([]);
    expect(rows(services, TAB.shopping)).toEqual([]);
  });
});

describe("fields the app sends only for its screen", () => {
  it("are ignored when a row is made", () => {
    const services = household();
    const values = {
      title: "Rachunki",
      who: "p2",
      due: null,
      time: null,
      done: false,
      inCalendar: false,
      changedBy: "p2",
      changedAt: "2020-01-01 00:00",
      id: "t-other",
    };
    const result = apply(services, [createRow("tasks", "t-1", values, stamp())]);
    expect(result.applied).toHaveLength(1);
    expect(cell(services, TAB.tasks, "t-1", "zmienil")).toBe("Mateusz");
    expect(cell(services, TAB.tasks, "t-1", "zmieniono")).toBe("2026-12-08 10:30");
    apply(services, [
      createRow("shopping", "s-1", { name: "Sól", addedBy: "p2", bought: false }, stamp()),
    ]);
    expect(cell(services, TAB.shopping, "s-1", "dodal")).toBe("Mateusz");
  });

  it("are ignored in a change, and the real fields go in", () => {
    const services = household({ [TAB.shopping]: [["s-1", "Mleko", "", "", "nie", "Ania"]] });
    const item = load(services).shopping[0];
    const change = update(updateRow("shopping", item, { quantity: "2 l", addedBy: "p1" }, stamp()));
    expect(apply(services, [change]).applied).toHaveLength(1);
    expect(rows(services, TAB.shopping)[0]).toEqual(["s-1", "Mleko", "2 l", "", "nie", "Ania"]);
  });
});
