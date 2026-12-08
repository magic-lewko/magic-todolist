import { describe, expect, it } from "vitest";
import { hashFor, tabFromHash, TABS } from "./tabs.ts";

describe("tabs", () => {
  it("reads every tab back from its address", () => {
    for (const tab of TABS) expect(tabFromHash(hashFor(tab.id))).toBe(tab.id);
  });

  it("falls back to Dziś for an empty or unknown address", () => {
    expect(tabFromHash("")).toBe("dzis");
    expect(tabFromHash("#/")).toBe("dzis");
    expect(tabFromHash("#/nie-ma")).toBe("dzis");
  });
});
