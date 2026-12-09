import { describe, expect, it } from "vitest";
import { closesSheet } from "./sheet-gesture.ts";

describe("closesSheet", () => {
  it("closes a sheet dragged down a quarter of its height, however slowly", () => {
    expect(closesSheet(150, 2000, 600)).toBe(true);
  });

  it("snaps a short slow drag back", () => {
    expect(closesSheet(100, 1000, 600)).toBe(false);
  });

  it("closes on a quick flick", () => {
    expect(closesSheet(60, 80, 600)).toBe(true);
  });

  it("ignores a tiny twitch, even a fast one", () => {
    expect(closesSheet(10, 5, 600)).toBe(false);
  });

  it("never closes when dragged up or not moved", () => {
    expect(closesSheet(0, 0, 600)).toBe(false);
    expect(closesSheet(-200, 50, 600)).toBe(false);
  });
});
