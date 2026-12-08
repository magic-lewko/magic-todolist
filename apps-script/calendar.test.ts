import { describe, expect, it, vi } from "vitest";
import { setMode } from "../src/lib/actions.ts";
import { TAB } from "./schema.ts";
import { apply, household, load, stamp } from "./test-calls.ts";
import { KEY_P2, OWNER_EMAIL, PARTNER_EMAIL } from "./test-kit.ts";

const task = ["t-1", "Kran", "Mateusz", "", "", "do zrobienia", "", "", "", ""];

describe("load: events of the calendar Dom", () => {
  it("reads the window from a week back to 8 weeks ahead in one read", () => {
    const services = household();
    const add = (date: string) =>
      services.calendar.addByHand({ title: date, date, start: "10:00", end: "11:00" }, OWNER_EMAIL);
    ["2026-11-30", "2026-12-01", "2026-12-08", "2027-02-02", "2027-02-03"].forEach(add);
    const data = load(services);
    expect(data.calendarReady).toBe(true);
    expect(data.events.map((event) => event.date)).toEqual([
      "2026-12-01",
      "2026-12-08",
      "2027-02-02",
    ]);
    expect(services.calendar.reads).toBe(1);
  });

  it("gives each event its person: the app's tag, else the colour, else who typed it in", () => {
    const services = household();
    const day = { date: "2026-12-09", start: "09:00", end: "10:00" };
    services.calendar.addByHand({ ...day, title: "Mój" }, OWNER_EMAIL);
    services.calendar.addByHand({ ...day, title: "Ani" }, PARTNER_EMAIL);
    services.calendar.addByHand({ ...day, title: "Niebieskie", color: "7" }, PARTNER_EMAIL);
    services.calendar.addByHand({ ...day, title: "Fioletowe", color: "3" }, OWNER_EMAIL);
    services.calendar.addByHand({ ...day, title: "Żółte", color: "5" }, OWNER_EMAIL);
    services.calendar.addByHand({ ...day, title: "Czerwone", color: "11" }, PARTNER_EMAIL);
    const who = Object.fromEntries(load(services).events.map((event) => [event.title, event.who]));
    expect(who).toEqual({
      Mój: "p1",
      Ani: "p2",
      Niebieskie: "p1",
      Fioletowe: "p2",
      Żółte: "both",
      Czerwone: "p2",
    });
  });

  it("trusts the tag of the app over the colour, and is p1 for everyone else when alone", () => {
    const services = household();
    const time = (clock: string) => ({ date: "2026-12-09", time: clock });
    services.calendar.create({
      title: "Z aplikacji",
      place: "",
      allDay: false,
      start: time("09:00"),
      end: time("10:00"),
      color: "7",
      tags: { mtl_who: "p2" },
    });
    services.calendar.addByHand({ title: "Ani", date: "2026-12-09" }, PARTNER_EMAIL);
    const whoIn = (events: { title: string; who: string }[]) =>
      Object.fromEntries(events.map((event) => [event.title, event.who]));
    expect(whoIn(load(services).events)).toEqual({ "Z aplikacji": "p2", Ani: "p2" });
    apply(services, [setMode("solo", stamp())]);
    expect(whoIn(load(services).events)).toEqual({ "Z aplikacji": "p2", Ani: "p1" });
  });

  it("gives all-day events their last day and keeps the real end of a night event", () => {
    const services = household();
    services.calendar.addByHand(
      { title: "Urlop", date: "2026-12-10", endDate: "2026-12-12" },
      OWNER_EMAIL,
    );
    services.calendar.addByHand({ title: "Imieniny", date: "2026-12-09" }, OWNER_EMAIL);
    services.calendar.addByHand(
      {
        title: "Sylwester",
        date: "2026-12-31",
        endDate: "2027-01-01",
        start: "22:00",
        end: "01:30",
      },
      PARTNER_EMAIL,
    );
    expect(services.calendar.all()[0].end.date).toBe("2026-12-13");
    const events = load(services).events.map(({ title, date, endDate, start, end }) => ({
      title,
      date,
      endDate,
      start,
      end,
    }));
    expect(events).toEqual([
      { title: "Imieniny", date: "2026-12-09", endDate: "2026-12-09", start: null, end: null },
      { title: "Urlop", date: "2026-12-10", endDate: "2026-12-12", start: null, end: null },
      {
        title: "Sylwester",
        date: "2026-12-31",
        endDate: "2027-01-01",
        start: "22:00",
        end: "01:30",
      },
    ]);
  });

  it("gives every day of a repeating event its own id", () => {
    const services = household();
    const first = services.calendar.addByHand({ title: "Basen", date: "2026-12-09" }, OWNER_EMAIL);
    services.calendar.addByHand({ title: "Basen", date: "2026-12-16" }, OWNER_EMAIL);
    const sameId = services.calendar.all().map((item) => ({ ...item, id: first }));
    vi.spyOn(services.calendar, "list").mockReturnValue(sameId);
    const ids = load(services).events.map((event) => event.id);
    expect(ids).toEqual([first, `${first}#2026-12-16`]);
  });

  it("says the calendar is unavailable and still loads the sheet when the calendar fails", () => {
    const services = household({ [TAB.tasks]: [task] });
    services.calendar.addByHand({ title: "Dentysta", date: "2026-12-08" }, OWNER_EMAIL);
    services.calendar.failing = true;
    const log = vi.fn();
    services.log = log;
    const data = load(services, KEY_P2);
    expect(data).toMatchObject({ calendarReady: false, events: [] });
    expect(data.tasks.map((item) => item.title)).toEqual(["Kran"]);
    expect(log).toHaveBeenCalledWith(expect.objectContaining({ message: "Calendar unavailable" }));
  });

  it("says the calendar is unavailable before Przygotuj arkusz made it", () => {
    const services = household({ [TAB.tasks]: [task] });
    const data = load({ ...services, calendar: null });
    expect(data).toMatchObject({ calendarReady: false, events: [] });
    expect(data.tasks).toHaveLength(1);
  });
});
