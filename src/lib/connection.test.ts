import { describe, expect, it } from "vitest";
import { overlay } from "./changes.ts";
import { parseLink, scriptUrl } from "./connection.ts";
import { dayLabel } from "./dates.ts";
import { demoSnapshot } from "./demo-data.ts";
import { syncMessage, type SyncView } from "./sync-message.ts";
import { waitingChanges } from "./text.ts";

const ID = "AKfycbTestScript_0123456789";
const KEY = "ab".repeat(32);

describe("parseLink", () => {
  it("reads the web app id and the key from the link of the Dom menu", () => {
    const link = `https://magic-lewko.github.io/magic-todolist/#/polacz?s=${ID}&k=${KEY}`;
    expect(parseLink(link)).toEqual({ scriptId: ID, key: KEY });
    expect(parseLink(`  ${link}\n`)).toEqual({ scriptId: ID, key: KEY });
  });

  it("reads the link when a messenger adds its own query", () => {
    const tail = `#/polacz?s=${ID}&k=${KEY}`;
    const site = "https://magic-lewko.github.io/magic-todolist/";
    expect(parseLink(`${site}?fbclid=IwAR0abc${tail}`)).toEqual({ scriptId: ID, key: KEY });
    expect(parseLink(`${site}?utm_source=x&s=bad&k=bad${tail}`)).toEqual({
      scriptId: ID,
      key: KEY,
    });
  });

  it("refuses anything else", () => {
    expect(parseLink("")).toBeNull();
    expect(parseLink(`https://x/#/polacz?s=${ID}`)).toBeNull();
    expect(parseLink(`https://x/#/polacz?s=../../evil&k=${KEY}`)).toBeNull();
    expect(parseLink(`https://x/#/polacz?s=${ID}&k=NOTHEX`)).toBeNull();
  });

  it("builds the script address itself", () => {
    expect(scriptUrl(ID)).toBe(`https://script.google.com/macros/s/${ID}/exec`);
    expect(() => scriptUrl("evil.com/x")).toThrow();
  });
});

describe("overlay", () => {
  it("puts waiting changes on top of the sheet data", () => {
    const base = demoSnapshot("2026-12-08");
    const at = "2026-12-08T09:00:00Z";
    const shown = overlay(base, [
      {
        id: "z-1",
        table: "tasks",
        rowId: "t-101",
        action: "update",
        values: { done: true },
        from: { done: false },
        at,
      },
      { id: "z-2", table: "shopping", rowId: "s-201", action: "delete", at },
    ]);
    expect(shown.tasks.find((task) => task.id === "t-101")?.done).toBe(true);
    expect(shown.shopping.some((item) => item.id === "s-201")).toBe(false);
    expect(base.tasks.find((task) => task.id === "t-101")?.done).toBe(false);
  });
});

describe("texts", () => {
  it("says how many changes wait", () => {
    expect(waitingChanges(1)).toBe("1 zmiana czeka");
    expect(waitingChanges(3)).toBe("3 zmiany czekają");
    expect(waitingChanges(5)).toBe("5 zmian czeka");
  });

  it("names days near today", () => {
    expect(dayLabel("2026-12-08", "2026-12-08")).toBe("dziś");
    expect(dayLabel("2026-12-09", "2026-12-08")).toBe("jutro");
    expect(dayLabel("2026-12-07", "2026-12-08")).toBe("wczoraj");
    expect(dayLabel("2026-12-24", "2026-12-08")).toBe("24 grudnia");
  });

  it("shows the sync line only when something is wrong, not during a normal save", () => {
    const view: SyncView = {
      source: "sheet",
      online: true,
      pending: 0,
      problem: null,
      notice: null,
    };
    expect(syncMessage(view)).toBeNull();
    expect(syncMessage({ ...view, pending: 1 })).toBeNull();
    expect(syncMessage({ ...view, source: "demo", pending: 2 })).toBeNull();
    expect(syncMessage({ ...view, online: false, pending: 1 })?.text).toBe(
      "Bez sieci: 1 zmiana czeka",
    );
    expect(syncMessage({ ...view, problem: "unreachable" })?.text).toBe(
      "Arkusz nie odpowiada. Pokazuję ostatnie dane.",
    );
    expect(syncMessage({ ...view, problem: "unauthorized" })).toMatchObject({ openSettings: true });
  });
});
