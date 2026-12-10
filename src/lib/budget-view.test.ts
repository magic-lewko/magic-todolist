import { describe, expect, it } from "vitest";
import { categoryText, expensesLink, headline, wholeZl } from "./budget-view.ts";

const NBSP = String.fromCharCode(160);
/** Non-breaking spaces inside numbers and before "zł", as the app writes them. */
const spaced = (text: string) => text.replace(/(?<=\d) (?=\d|zł)/g, NBSP);

describe("budget headline", () => {
  it("shows what is left in whole złote, rounded down", () => {
    expect(headline(97_850, 530_000)).toEqual({
      amount: spaced("4 321"),
      over: false,
      under: spaced("zostało z 5 300 zł, wydane 978,50 zł"),
    });
  });

  it("shows how much is over the limit, rounded up", () => {
    expect(headline(554_010, 530_000)).toEqual({
      amount: "241",
      over: true,
      under: spaced("ponad limit 5 300 zł, wydane 5 540,10 zł"),
    });
  });

  it("shows what was spent when there are no limits", () => {
    expect(headline(30_000, 0)).toEqual({
      amount: "300",
      over: false,
      under: "wydane w tym miesiącu, bez limitów",
    });
  });

  it("spaces thousands with non-breaking spaces", () => {
    expect(wholeZl(1_234_567)).toBe(spaced("1 234 567"));
    expect(wholeZl(999)).toBe("999");
  });
});

describe("categories and the expenses link", () => {
  it("writes a category as spent of limit, without a limit only spent", () => {
    expect(categoryText({ category: "Jedzenie", spent: 15_640, limit: 200_000 })).toBe(
      spaced("156 z 2 000"),
    );
    expect(categoryText({ category: "Prezenty", spent: 4_550, limit: 0 })).toBe("46");
  });

  it("counts the expenses of the month with the month in the locative", () => {
    expect(expensesLink(6, "2026-12")).toBe("6 wydatków w grudniu");
    expect(expensesLink(1, "2026-05")).toBe("1 wydatek w maju");
    expect(expensesLink(3, "2026-11")).toBe("3 wydatki w listopadzie");
    expect(expensesLink(0, "2026-02")).toBe("Brak wydatków w lutym");
  });
});
