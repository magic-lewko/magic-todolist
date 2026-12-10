import { describe, expect, it } from "vitest";
import { hasAddButton, hashFor, hashQuery, SCREENS, screenLabel, tabFromHash } from "./tabs.ts";

describe("tabs", () => {
  it("reads every screen back from its address", () => {
    for (const screen of SCREENS) expect(tabFromHash(hashFor(screen.id))).toBe(screen.id);
  });

  it("falls back to Dziś for an empty, unknown or old Więcej address", () => {
    expect(tabFromHash("")).toBe("dzis");
    expect(tabFromHash("#/")).toBe("dzis");
    expect(tabFromHash("#/nie-ma")).toBe("dzis");
    expect(tabFromHash("#/wiecej")).toBe("dzis");
  });

  it("lists all eight sections in the order of the mockup", () => {
    expect(SCREENS.map((screen) => screen.label)).toEqual([
      "Dziś",
      "Zadania",
      "Zakupy",
      "Kalendarz",
      "Obowiązki",
      "Budżet",
      "Trening",
      "Jedzonko",
    ]);
    expect(screenLabel("budzet")).toBe("Budżet");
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
