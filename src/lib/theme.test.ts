import { describe, expect, it } from "vitest";
import { readChoice, resolveTheme } from "./theme.ts";

describe("theme", () => {
  it("follows the phone unless the person chose light or dark", () => {
    expect(resolveTheme("auto", true)).toBe("dark");
    expect(resolveTheme("auto", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("reads anything unknown or missing as auto", () => {
    expect(readChoice(null)).toBe("auto");
    expect(readChoice("sepia")).toBe("auto");
    expect(readChoice("dark")).toBe("dark");
  });
});
