import { describe, expect, it } from "vitest";
import { plural } from "./text.ts";

describe("plural", () => {
  it.each([
    [0, "0 rzeczy"],
    [1, "1 rzecz"],
    [2, "2 rzeczy"],
    [5, "5 rzeczy"],
  ])("rzecz %i", (count, expected) => {
    expect(plural(count, "rzecz", "rzeczy", "rzeczy")).toBe(expected);
  });

  it.each([
    [1, "1 wydarzenie"],
    [3, "3 wydarzenia"],
    [5, "5 wydarzeń"],
    [12, "12 wydarzeń"],
    [22, "22 wydarzenia"],
    [114, "114 wydarzeń"],
  ])("wydarzenie %i", (count, expected) => {
    expect(plural(count, "wydarzenie", "wydarzenia", "wydarzeń")).toBe(expected);
  });
});
