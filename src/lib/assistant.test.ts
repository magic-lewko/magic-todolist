import { describe, expect, it } from "vitest";
import { assistantCount, assistantSummary, isReady, resultLines } from "./assistant.ts";
import { demoSnapshot } from "./demo-data.ts";

describe("the Asystent (T18)", () => {
  it("is ready once Claude wrote a result or a message", () => {
    expect(isReady({})).toBe(false);
    expect(isReady({ result: "  ", message: "" })).toBe(false);
    expect(isReady({ result: "Hydro-Serwis" })).toBe(true);
    expect(isReady({ message: "Dzień dobry" })).toBe(true);
  });

  it("counts its open tasks and the ready ones for the tile on Dziś", () => {
    const count = assistantCount(demoSnapshot("2026-12-08").tasks);
    expect(count).toEqual({ open: 3, ready: 2 });
    expect(assistantSummary(count)).toBe("2 gotowe");
    expect(assistantSummary({ open: 1, ready: 0 })).toBe("1 czeka");
  });

  it("reads the column wynik: one option per line, the name, the rest and a link", () => {
    const text = [
      "Hydro-Serwis Nowak · 4,9 (212 opinii) · od 150 zł · https://example.com/hydro",
      "",
      "• Instal-Max · 4,7",
      "Zadzwonić po 9:00",
      "https://example.com/sam-link",
    ].join("\r\n");
    expect(resultLines(text)).toEqual([
      {
        title: "Hydro-Serwis Nowak",
        details: "4,9 (212 opinii) · od 150 zł",
        link: "https://example.com/hydro",
      },
      { title: "Instal-Max", details: "4,7", link: null },
      { title: "Zadzwonić po 9:00", details: "", link: null },
      { title: "https://example.com/sam-link", details: "", link: "https://example.com/sam-link" },
    ]);
  });

  it("never makes a link of anything but http and https", () => {
    expect(resultLines("Strona · javascript:alert(1)")[0].link).toBeNull();
    expect(resultLines(undefined)).toEqual([]);
  });
});
