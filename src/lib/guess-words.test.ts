import { describe, expect, it } from "vitest";
import {
  colonTime,
  dateOf,
  dayOf,
  dotTime,
  everyOf,
  lastWeekday,
  looseTime,
  nextWeekday,
} from "./guess-when.ts";
import { isNameForm, joinDigitGroups, readSignals, withoutQuantities } from "./guess-words.ts";
import type { Person } from "./types.ts";

const TODAY = "2026-12-10";
const PEOPLE: Person[] = [
  { id: "p1", name: "Ola" },
  { id: "p2", name: "Kuba" },
];

const read = (text: string, people: Person[] = PEOPLE) => readSignals(text, TODAY, people);

describe("days", () => {
  it.each([
    ["dziś", "2026-12-10"],
    ["dzisiaj", "2026-12-10"],
    ["jutro", "2026-12-11"],
    ["pojutrze", "2026-12-12"],
    ["piątek", "2026-12-11"],
    ["piatku", "2026-12-11"],
    ["czwartek", "2026-12-17"],
    ["poniedziałek", "2026-12-14"],
    ["środę", "2026-12-16"],
    ["niedzielę", "2026-12-13"],
  ])("%s on Thursday 10.12 is %s", (word, day) => {
    expect(dayOf(word, TODAY)).toBe(day);
  });

  it("knows no other words", () => {
    expect(dayOf("mleko", TODAY)).toBeNull();
  });

  it("reads 'wczoraj' and 'przedwczoraj'", () => {
    expect(dayOf("wczoraj", TODAY)).toBe("2026-12-09");
    expect(dayOf("przedwczoraj", "2026-12-01")).toBe("2026-11-29");
  });

  it("the last weekday is today or earlier, also across a month; the next one is ahead", () => {
    expect(lastWeekday(0, "2026-12-01")).toBe("2026-11-30");
    expect(lastWeekday(1, "2026-12-01")).toBe("2026-12-01");
    expect(lastWeekday(2, "2026-12-01")).toBe("2026-11-25");
    expect(nextWeekday(1, "2026-12-01")).toBe("2026-12-08");
    expect(nextWeekday(0, "2026-12-01")).toBe("2026-12-07");
  });

  it.each([
    ["12.12", "2026-12-12"],
    ["5.12", "2026-12-05"],
    ["5.01", "2027-01-05"],
    ["29.02", null],
    ["31.04", null],
    ["12.12.2027", "2027-12-12"],
    ["1.2.27", "2027-02-01"],
    ["18.00", null],
    ["45.90", null],
  ])("date %s is %s, the closest one without a year", (word, day) => {
    expect(dateOf(word, TODAY)).toBe(day);
  });
});

describe("times", () => {
  it("reads 18:00, 18.00 and a bare hour after 'o'", () => {
    expect(colonTime("18:00")).toBe("18:00");
    expect(colonTime("7:05")).toBe("07:05");
    expect(colonTime("24:00")).toBeNull();
    expect(colonTime("18:60")).toBeNull();
    expect(dotTime("18.00")).toBe("18:00");
    expect(dotTime("18")).toBeNull();
    expect(looseTime("18")).toBe("18:00");
    expect(looseTime("9.30")).toBe("09:30");
  });
});

describe("everyOf", () => {
  it.each([
    [["codziennie"], 1, 1],
    [["co", "tydzień"], 7, 2],
    [["co", "tydzien"], 7, 2],
    [["co", "miesiąc"], 30, 2],
    [["co", "3", "dni"], 3, 3],
    [["co", "dwa", "tygodnie"], 14, 3],
    [["co", "2", "tygodnie"], 14, 3],
  ])("%j is every %i days", (words, days, take) => {
    expect(everyOf(words)).toEqual({ days, take });
  });

  it("needs a real repeat of 1 to 365 days", () => {
    expect(everyOf(["co", "kupić"])).toBeNull();
    expect(everyOf(["co", "400", "dni"])).toBeNull();
    expect(everyOf(["co", "0", "dni"])).toBeNull();
    expect(everyOf(["co"])).toBeNull();
  });
});

describe("isNameForm", () => {
  it.each([
    ["kuba", "Kuba", true],
    ["kuby", "Kuba", true],
    ["oli", "Ola", true],
    ["ani", "Ania", true],
    ["mateusza", "Mateusz", true],
    ["kubę", "Kuba", false],
    ["olej", "Ola", false],
    ["ale", "Ala", false],
  ])("%s for %s: %s", (word, name, yes) => {
    expect(isNameForm(word, name)).toBe(yes);
  });
});

describe("readSignals", () => {
  it("takes the words it understands out of the title", () => {
    expect(read("jutro o 18 dentysta")).toEqual({
      words: ["dentysta"],
      day: "2026-12-11",
      weekday: null,
      time: "18:00",
      amount: null,
      everyDays: null,
      who: null,
    });
  });

  it("reads '120 zł', '120zł', '45,90' and '45.90' as amounts in grosze", () => {
    expect(read("120 zł paliwo").amount).toBe(12000);
    expect(read("120zł").amount).toBe(12000);
    expect(read("45,90 biedronka").amount).toBe(4590);
    expect(read("45.90").amount).toBe(4590);
    expect(read("2 mleka").amount).toBeNull();
  });

  it("joins thousands written with spaces, also non-breaking ones", () => {
    expect(read("2 500 zł czynsz")).toMatchObject({ amount: 250000, words: ["czynsz"] });
    expect(read("1 234,50 biedronka")).toMatchObject({ amount: 123450, words: ["biedronka"] });
    expect(read(`2${String.fromCharCode(160)}500 zł`).amount).toBe(250000);
    expect(joinDigitGroups("12.12 500 zł")).toBe("12.12 500 zł");
    expect(joinDigitGroups("co 3 dni")).toBe("co 3 dni");
    expect(joinDigitGroups("10 000 000 zł")).toBe("10000000 zł");
  });

  it("a number with a unit is an amount of a product, kept in the title as written", () => {
    for (const text of ["woda 1,5 l", "ser 0,5 kg", "mąka 1 kg", "jogurt 2 szt", "mleko 3,2%"]) {
      expect(read(text)).toMatchObject({ amount: null, words: text.split(" ") });
    }
    expect(read("ser 0,5kg").words).toEqual(["ser", "0,5kg"]);
    expect(read("jogurt 2 szt.").words).toEqual(["jogurt", "2", "szt."]);
  });

  it("counts words without numbers and quantities", () => {
    expect(withoutQuantities(["mąka", "1", "kg"])).toEqual(["mąka"]);
    expect(withoutQuantities(["mleko", "3,2%"])).toEqual(["mleko"]);
    expect(withoutQuantities(["2", "mleka"])).toEqual(["mleka"]);
    expect(withoutQuantities(["witamina", "g"])).toEqual(["witamina", "g"]);
  });

  it("keeps the weekday of a weekday name", () => {
    expect(read("piątek kino")).toMatchObject({ day: "2026-12-11", weekday: 4 });
    expect(read("jutro kino")).toMatchObject({ day: "2026-12-11", weekday: null });
  });

  it("keeps 'w', 'na', 'do' before a day and 'dla' before a name out of the title", () => {
    expect(read("w piątek kino").words).toEqual(["kino"]);
    expect(read("na 12.12 prezent").words).toEqual(["prezent"]);
    expect(read("prezent dla Kuby").words).toEqual(["prezent"]);
    expect(read("prezent dla Kuby").who).toBe("p2");
  });

  it("reads 'razem' and 'oboje' as both", () => {
    expect(read("kino razem").who).toBe("both");
    expect(read("oboje sprzątanie").who).toBe("both");
  });

  it("leaves a name after another preposition in the title", () => {
    const signals = read("zadzwonić do Kuby");
    expect(signals.who).toBeNull();
    expect(signals.words).toEqual(["zadzwonić", "do", "Kuby"]);
  });

  it("reads no names and no 'razem' alone (no people given)", () => {
    expect(read("Kuba razem", [])).toMatchObject({ who: null, words: ["Kuba", "razem"] });
  });

  it("keeps a second day or time in the title", () => {
    const signals = read("jutro albo pojutrze 18:00 19:00");
    expect(signals.day).toBe("2026-12-11");
    expect(signals.time).toBe("18:00");
    expect(signals.words).toEqual(["albo", "pojutrze", "19:00"]);
  });

  it("ignores commas and full stops around the words", () => {
    expect(read("dentysta, jutro.")).toMatchObject({ words: ["dentysta,"], day: "2026-12-11" });
  });
});
