import { describe, expect, it } from "vitest";
import { barTab, hashFor, SCREENS, tabFromHash, TABS } from "./tabs.ts";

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
  });
});
