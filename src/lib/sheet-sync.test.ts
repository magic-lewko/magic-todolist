import { describe, expect, it, vi } from "vitest";
import { KEY_P2 } from "../../apps-script/test-kit.ts";
import { createEvent } from "./actions.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";
import { CONFLICT_NOTICE, SHEET_SNAPSHOT_KEY } from "./sheet-sync.ts";
import { connected, history, sheet, status } from "./test-phone.ts";

describe("SheetSync", () => {
  it("shows the data saved by the T2 app after the update, also without network", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    const saved = phoneA.store.data.get(SHEET_SNAPSHOT_KEY) as {
      snapshot: { statuses?: unknown; calendarReady?: unknown; household: { sections?: unknown } };
    };
    delete saved.snapshot.statuses;
    delete saved.snapshot.calendarReady;
    delete saved.snapshot.household.sections;
    phoneA.net.state = "down";
    await phoneA.sync.open();
    expect(phoneA.last().snapshot).toMatchObject({ statuses: [], calendarReady: false });
    expect(phoneA.last().snapshot?.household.sections).toEqual(DEFAULT_SECTIONS);
    expect(phoneA.last().snapshot?.tasks.map((task) => task.title)).toEqual(["Kran"]);
  });

  it("keeps an event while the calendar is down, sends the rest and still reads the sheet", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    services.calendar.failing = true;
    services.log = vi.fn();
    const event = {
      who: "p1",
      title: "Dentysta",
      place: "",
      start: "15:30",
      end: "16:30",
    } as const;
    const day = { date: "2026-12-09", endDate: "2026-12-09" };
    const at = { id: "z-event", at: "2026-12-08T09:00:00.000Z" };
    await phoneA.sync.change(createEvent("e-1", { ...event, ...day }, at));
    await phoneA.tick("z-1", 1);
    expect(await phoneA.sync.sync()).toBe(false);
    expect(status(services)).toBe("zrobione");
    expect(phoneA.last()).toMatchObject({ pending: 1, problem: null });
    expect(phoneA.net.calls.at(-1)?.action).toBe("apply");
    expect(phoneA.last().snapshot).toMatchObject({ calendarReady: false });

    services.calendar.failing = false;
    await phoneA.sync.sync();
    expect(phoneA.last()).toMatchObject({ pending: 0, problem: null });
    expect(services.calendar.all().map((item) => item.title)).toEqual(["Dentysta"]);
  });

  it("shows a tick at once and keeps it while there is no network", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    phoneA.net.state = "down";
    await phoneA.tick("z-1");
    expect(phoneA.last()).toMatchObject({ pending: 1 });
    expect(await phoneA.sync.sync()).toBe(true);
    expect(phoneA.last()).toMatchObject({ pending: 1, problem: "offline" });
    expect(phoneA.last().snapshot?.tasks[0].done).toBe(true);
    expect(status(services)).toBe("do zrobienia");
  });

  it("sends the queue when the network is back and shows the sheet from that answer", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    phoneA.net.state = "down";
    await phoneA.tick("z-1");
    phoneA.net.state = "up";
    expect(await phoneA.sync.sync()).toBe(false);
    expect(phoneA.last()).toMatchObject({ pending: 0, problem: null });
    expect(status(services)).toBe("zrobione");
    expect(phoneA.net.calls.map((body) => body.action)).toEqual(["load", "apply"]);
  });

  it("does not read the sheet before the waiting changes are sent", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    phoneA.net.state = "html";
    await phoneA.tick("z-1");
    await phoneA.sync.sync();
    expect(phoneA.net.calls.at(-1)?.action).toBe("apply");
    expect(phoneA.last()).toMatchObject({ pending: 1, problem: "unreachable" });
    expect(phoneA.last().snapshot?.tasks[0].done).toBe(true);
  });

  it("sends again after a lost answer without logging the change twice", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    phoneA.net.state = "lose-reply";
    await phoneA.tick("z-1");
    await phoneA.sync.sync();
    phoneA.net.state = "up";
    await phoneA.sync.sync();
    expect(phoneA.last().pending).toBe(0);
    expect(history(services)).toHaveLength(1);
  });

  it("keeps the newer tick of the other person and says so", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    const phoneB = await connected(services, KEY_P2);
    phoneA.net.state = "down";
    await phoneA.tick("z-1");
    await phoneB.tick("z-2", 5);
    await phoneB.sync.sync();
    await phoneB.tick("z-3", 10);
    await phoneB.sync.sync();
    phoneA.net.state = "up";
    await phoneA.sync.sync();
    expect(phoneA.last()).toMatchObject({ pending: 0, notice: CONFLICT_NOTICE });
    expect(phoneA.last().snapshot?.tasks[0].done).toBe(false);
    expect(history(services).map((row) => row[2])).toEqual([
      "zrobione",
      "przywrócone",
      "konflikt: zrobione",
    ]);
  });

  it("keeps the queue when the key stops working", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    services.keys = () => ({ p1: "c".repeat(64), p2: KEY_P2 });
    await phoneA.tick("z-1");
    expect(await phoneA.sync.sync()).toBe(false);
    expect(phoneA.last()).toMatchObject({ pending: 1, problem: "unauthorized" });
  });

  it("sends the waiting changes after a new link of the same person", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    const newKey = "e".repeat(64);
    services.keys = () => ({ p1: newKey, p2: KEY_P2 });
    await phoneA.tick("z-1");
    await phoneA.sync.sync();
    const again = await connected(services, newKey, phoneA.store);
    expect(again.last().pending).toBe(1);
    expect(await again.sync.sync()).toBe(false);
    expect(again.last()).toMatchObject({ pending: 0, problem: null });
    expect(status(services)).toBe("zrobione");
  });

  it("keeps a tap made while the sheet is answering and sends it too", async () => {
    const services = sheet();
    const phoneA = await connected(services);
    let answer = () => {};
    phoneA.net.hold = new Promise((resolve) => (answer = resolve));
    await phoneA.tick("z-1");
    const sending = phoneA.sync.sync();
    await vi.waitFor(() => expect(phoneA.net.calls.at(-1)?.action).toBe("apply"));
    await phoneA.tick("z-2", 1);
    answer();
    await sending;
    expect(phoneA.net.calls.map((body) => body.action)).toEqual(["load", "apply", "apply"]);
    expect(phoneA.last()).toMatchObject({ pending: 0 });
    expect(history(services).map((row) => row[2])).toEqual(["zrobione", "przywrócone"]);
  });
});
