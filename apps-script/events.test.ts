import { describe, expect, it, vi } from "vitest";
import { createEvent, type NewEvent } from "../src/lib/actions.ts";
import type { Change } from "../src/lib/protocol.ts";
import { apply, history, household, load, stamp } from "./test-calls.ts";
import { KEY_P2 } from "./test-kit.ts";

const dentist: NewEvent = {
  who: "p2",
  title: "Dentysta",
  place: "ul. Polna 3",
  date: "2026-12-09",
  endDate: "2026-12-09",
  start: "15:30",
  end: "16:30",
};

describe("events added in the app", () => {
  it("makes the event in Dom with the person's tag and colour", () => {
    const services = household();
    const result = apply(services, [createEvent("e-1", dentist, stamp())], KEY_P2);
    expect(result.applied).toHaveLength(1);
    expect(services.calendar.all()).toEqual([
      expect.objectContaining({
        title: "Dentysta",
        place: "ul. Polna 3",
        allDay: false,
        start: { date: "2026-12-09", time: "15:30" },
        end: { date: "2026-12-09", time: "16:30" },
        color: "3",
        tags: { mtl_id: "e-1", mtl_who: "p2" },
      }),
    ]);
    expect(result.snapshot.events).toEqual([{ id: "e-1", ...dentist }]);
    expect(history(services)).toEqual(["dodano: Dentysta"]);
  });

  it("makes a shared all-day event over several days in Banana", () => {
    const services = household();
    const trip = {
      ...dentist,
      who: "both",
      title: "Wyjazd",
      endDate: "2026-12-11",
      start: null,
      end: null,
    };
    apply(services, [createEvent("e-2", trip, stamp())]);
    const [item] = services.calendar.all();
    expect(item).toMatchObject({ allDay: true, color: "5", tags: { mtl_who: "both" } });
    expect([item.start.date, item.end.date]).toEqual(["2026-12-09", "2026-12-12"]);
    expect(load(services).events).toEqual([{ id: "e-2", ...trip }]);
  });

  it("makes the event once when the change comes twice, also after a lost answer", () => {
    const services = household();
    const change = createEvent("e-3", dentist, stamp());
    apply(services, [change, change]);
    apply(services, [{ ...change, id: "resent-after-crash" }]);
    expect(services.calendar.all()).toHaveLength(1);
  });

  it("skips an event that makes no sense", () => {
    const services = household();
    const bad: Partial<NewEvent>[] = [
      { title: "  " },
      { title: "x".repeat(501) },
      { date: "2026-02-30", endDate: "2026-02-30" },
      { start: "25:00" },
      { end: null },
      { start: "17:00", end: "16:00" },
      { endDate: "2026-12-08" },
      { who: "p3" },
    ];
    const changes = bad.map((values, index) =>
      createEvent(`e-${index}`, { ...dentist, ...values }, stamp()),
    );
    expect(apply(services, changes).skipped).toHaveLength(bad.length);
    expect(services.calendar.all()).toEqual([]);
  });

  it("allows a night event that ends the next day", () => {
    const services = household();
    const night = {
      ...dentist,
      title: "Dyżur",
      endDate: "2026-12-10",
      start: "22:00",
      end: "06:00",
    };
    expect(apply(services, [createEvent("e-4", night, stamp())]).applied).toHaveLength(1);
  });

  it("keeps the event for later when the calendar is unavailable, and the rest still goes in", () => {
    const services = household();
    services.calendar.failing = true;
    services.log = vi.fn();
    const task: Change = {
      id: "task",
      table: "tasks",
      rowId: "t-1",
      action: "create",
      values: { title: "Kran", who: "p1", due: null, time: null, done: false, inCalendar: false },
      at: stamp().at,
    };
    const event = createEvent("e-5", dentist, stamp());
    const result = apply(services, [event, task]);
    expect(result.later).toEqual([event.id]);
    expect(result.skipped).toEqual([]);
    expect(result.applied).toEqual(["task"]);
    expect(result.snapshot.calendarReady).toBe(false);
    expect(services.log).toHaveBeenCalled();
    const missing = apply({ ...services, calendar: null }, [createEvent("e-6", dentist, stamp())]);
    expect(missing.later).toHaveLength(1);

    services.calendar.failing = false;
    expect(apply(services, [event]).applied).toEqual([event.id]);
    expect(apply(services, [event]).applied).toEqual([event.id]);
    expect(services.calendar.all().map((item) => item.title)).toEqual(["Dentysta"]);
    expect(history(services).filter((line) => line === "dodano: Dentysta")).toHaveLength(1);
  });

  it("does not edit or delete events from the app", () => {
    const services = household();
    apply(services, [createEvent("e-7", dentist, stamp())]);
    const base = { table: "events", rowId: "e-7", at: stamp().at } as const;
    const result = apply(services, [
      { ...base, id: "u", action: "update", values: { title: "X" }, from: {} },
      { ...base, id: "d", action: "delete" },
    ]);
    expect(result.skipped).toEqual(["u", "d"]);
    expect(services.calendar.all()[0].title).toBe("Dentysta");
  });
});
