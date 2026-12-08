import { describe, expect, it } from "vitest";
import { clearStatus, setMode, setStatus } from "../src/lib/actions.ts";
import { renamePerson } from "./rename.ts";
import { TAB } from "./schema.ts";
import { apply, history, household, load, rows, stamp } from "./test-calls.ts";
import { KEY_P2 } from "./test-kit.ts";

const settingValue = (services: ReturnType<typeof household>, key: string) =>
  rows(services, TAB.settings).find((row) => row[0] === key)?.[1];

describe("status Teraz", () => {
  it("writes my status with its end and shows it to both phones", () => {
    const services = household();
    const result = apply(services, [setStatus("p1", "Na zakupach", "2026-12-08 11:30", stamp())]);
    expect(result.applied).toHaveLength(1);
    expect(rows(services, TAB.status)).toEqual([
      ["Mateusz", "Na zakupach", "2026-12-08 11:30", "2026-12-08 10:30"],
    ]);
    const mine = { person: "p1", label: "Na zakupach", until: "2026-12-08 11:30" };
    expect(result.snapshot.statuses).toEqual([mine]);
    expect(load(services, KEY_P2).statuses).toEqual([mine]);
    expect(history(services)).toEqual(["status: Na zakupach"]);
  });

  it("goes back to the calendar in the same row, and the later change wins", () => {
    const services = household();
    apply(services, [setStatus("p1", "U lekarza", "2026-12-08 11:30", stamp())]);
    apply(services, [setStatus("p1", "Śpię", "2026-12-09 00:15", stamp(5))]);
    expect(load(services).statuses).toEqual([
      { person: "p1", label: "Śpię", until: "2026-12-09 00:15" },
    ]);
    apply(services, [clearStatus("p1", stamp(10))]);
    expect(rows(services, TAB.status)).toEqual([["Mateusz", "", "", "2026-12-08 10:40"]]);
    expect(load(services).statuses).toEqual([]);
    expect(history(services)).toEqual(["status: U lekarza", "status: Śpię", "status z kalendarza"]);
  });

  it("sets only my own status, and only with a full end", () => {
    const services = household();
    const result = apply(services, [
      setStatus("p2", "Nie przeszkadzać", "2026-12-08 11:30", stamp()),
      setStatus("p1", "W drodze do domu", "11:30", stamp()),
      setStatus("p1", "W drodze do domu", "2026-02-30 11:30", stamp()),
      { ...setStatus("p1", "W drodze", "2026-12-08 11:30", stamp()), action: "create" } as never,
    ]);
    expect(result.skipped).toHaveLength(4);
    expect(rows(services, TAB.status)).toEqual([]);
    const ania = apply(
      services,
      [setStatus("p2", "Nie przeszkadzać", "2026-12-08 12:00", stamp())],
      KEY_P2,
    );
    expect(ania.applied).toHaveLength(1);
    expect(rows(services, TAB.status)[0].slice(0, 2)).toEqual(["Ania", "Nie przeszkadzać"]);
  });

  it("reads only rows with a label and a full end, also a date cell", () => {
    const services = household({
      [TAB.status]: [
        ["Mateusz", "Na zakupach", "16:20", ""],
        ["ania", "U lekarza", new Date(2026, 11, 8, 16, 20), ""],
        ["Zosia", "Śpię", "2026-12-08 16:20", ""],
      ],
    });
    expect(load(services).statuses).toEqual([
      { person: "p2", label: "U lekarza", until: "2026-12-08 16:20" },
    ]);
  });

  it("follows a new name typed in Ustawienia", () => {
    const services = household({ [TAB.status]: [["Ania", "Śpię", "2026-12-08 23:00", ""]] });
    renamePerson(services.book, { from: "Ania", to: "Anna" });
    expect(rows(services, TAB.status)[0][0]).toBe("Anna");
  });
});

describe("mode Tylko ja", () => {
  it("writes the mode into Ustawienia and answers with it at once", () => {
    const services = household();
    const solo = apply(services, [setMode("solo", stamp())]);
    expect(settingValue(services, "tryb")).toBe("solo");
    expect(solo.snapshot.household.mode).toBe("solo");
    expect(load(services, KEY_P2).household.mode).toBe("solo");
    apply(services, [setMode("duo", stamp(1))], KEY_P2);
    expect(settingValue(services, "tryb")).toBe("para");
    expect(history(services)).toEqual(["tryb: solo", "tryb: para"]);
  });

  it("keeps the newer mode when an older change arrives late", () => {
    const services = household();
    apply(services, [setMode("duo", stamp(60))], KEY_P2);
    const late = apply(services, [setMode("solo", stamp())]);
    expect(late.conflicts).toHaveLength(1);
    expect(settingValue(services, "tryb")).toBe("para");
    expect(late.snapshot.household.mode).toBe("duo");
  });

  it("adds the row when it is missing and changes nothing else", () => {
    const services = household();
    services.book.tab(TAB.settings)?.deleteRow(0);
    apply(services, [setMode("solo", stamp())]);
    expect(rows(services, TAB.settings).find((row) => row[0] === "tryb")).toEqual([
      "tryb",
      "solo",
      "2026-12-08 10:30",
    ]);
    const other = { ...setMode("solo", stamp()), rowId: "osoba_1" };
    const wrong = { ...setMode("duo", stamp()), values: { mode: "trio" } };
    expect(apply(services, [other, wrong]).skipped).toHaveLength(2);
    expect(settingValue(services, "osoba_1")).toBe("Mateusz");
  });
});
