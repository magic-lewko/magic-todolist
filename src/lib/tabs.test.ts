import { describe, expect, it } from "vitest";
import {
  BAR_SCREENS,
  hasAddButton,
  hashFor,
  hashQuery,
  isMoreScreen,
  MORE_SCREENS,
  SCREENS,
  screenLabel,
  tabFromHash,
} from "./tabs.ts";

describe("tabs", () => {
  it("reads every screen back from its address", () => {
    for (const screen of SCREENS) expect(tabFromHash(hashFor(screen.id))).toBe(screen.id);
  });

  it("falls back to Dziś for an empty, unknown or removed address", () => {
    expect(tabFromHash("")).toBe("dzis");
    expect(tabFromHash("#/")).toBe("dzis");
    expect(tabFromHash("#/nie-ma")).toBe("dzis");
    expect(tabFromHash("#/wiecej")).toBe("dzis");
    expect(tabFromHash("#/obowiazki")).toBe("dzis");
    expect(tabFromHash("#/budzet")).toBe("dzis");
  });

  it("puts four screens into the bar and the rest under Więcej", () => {
    const labels = (screens: readonly { label: string }[]) => screens.map((screen) => screen.label);
    expect(labels(BAR_SCREENS)).toEqual(["Dziś", "Zadania", "Zakupy", "Kalendarz"]);
    expect(labels(MORE_SCREENS)).toEqual(["Trening", "Jedzonko"]);
    expect(SCREENS.map((screen) => screen.id).filter(isMoreScreen)).toEqual([
      "trening",
      "jedzonko",
    ]);
    expect(screenLabel("jedzonko")).toBe("Jedzonko");
  });

  it("reads the screen and the data of a shared link", () => {
    expect(tabFromHash("#/jedzonko?book=abc")).toBe("jedzonko");
    expect(hashQuery("#/jedzonko?book=abc&x=1").get("book")).toBe("abc");
    expect(hashQuery("#/trening").get("plans")).toBeNull();
  });

  it("hides the plus where the screen has its own bottom controls", () => {
    expect(
      ["dzis", "kalendarz", "trening", "jedzonko"].map((tab) => hasAddButton(tab as never)),
    ).toEqual([true, true, false, false]);
  });
});
