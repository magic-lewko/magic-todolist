import { describe, expect, it } from "vitest";
import { barTab, hasAddButton, hashFor, hashQuery, SCREENS, tabFromHash, TABS } from "./tabs.ts";

describe("tabs", () => {
  it("reads every screen back from its address", () => {
    for (const screen of SCREENS) expect(tabFromHash(hashFor(screen.id))).toBe(screen.id);
  });

  it("falls back to Dziś for an empty or unknown address", () => {
    expect(tabFromHash("")).toBe("dzis");
    expect(tabFromHash("#/")).toBe("dzis");
    expect(tabFromHash("#/nie-ma")).toBe("dzis");
  });

  it("keeps five items on the bar, the last one Więcej", () => {
    expect(TABS.map((tab) => tab.label)).toEqual([
      "Dziś",
      "Zadania",
      "Zakupy",
      "Kalendarz",
      "Więcej",
    ]);
  });

  it("lights Więcej while Obowiązki is open, and the screen itself otherwise", () => {
    expect(barTab("obowiazki")).toBe("wiecej");
    expect(barTab("zakupy")).toBe("zakupy");
    for (const tab of ["budzet", "trening", "jedzonko"] as const)
      expect(barTab(tab)).toBe("wiecej");
  });

  it("reads the screen and the data of a shared link", () => {
    expect(tabFromHash("#/jedzonko?book=abc")).toBe("jedzonko");
    expect(hashQuery("#/jedzonko?book=abc&x=1").get("book")).toBe("abc");
    expect(hashQuery("#/trening").get("plans")).toBeNull();
  });

  it("hides the plus where the screen has its own bottom controls", () => {
    expect(
      ["dzis", "budzet", "trening", "jedzonko"].map((tab) => hasAddButton(tab as never)),
    ).toEqual([true, true, false, false]);
  });
});
