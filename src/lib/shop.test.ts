import { describe, expect, it } from "vitest";
import { DEFAULT_SECTIONS } from "./sections.ts";
import {
  capitalise,
  guessDepartment,
  guessSection,
  newShopItem,
  sectionOptions,
  shopGroups,
  shopSubtitle,
} from "./shop.ts";
import type { ShopItem } from "./types.ts";

const item = (id: string, section: string, bought = false): ShopItem => ({
  id,
  name: id,
  quantity: "",
  section,
  bought,
  addedBy: "p1",
});

describe("guessDepartment", () => {
  it.each([
    ["ser", "Nabiał"],
    ["ser żółty", "Nabiał"],
    ["Mleko 2%", "Nabiał"],
    ["jajka", "Nabiał"],
    ["Chleb żytni", "Pieczywo"],
    ["bułki", "Pieczywo"],
    ["pomidory", "Warzywa i owoce"],
    ["Jabłka", "Warzywa i owoce"],
    ["kurczak", "Mięso i ryby"],
    ["Łosoś", "Mięso i ryby"],
    ["lody", "Mrożonki"],
    ["kawa ziarnista", "Spiżarnia"],
    ["papier do pieczenia", "Spiżarnia"],
    ["papier toaletowy", "Chemia"],
    ["płyn do naczyń", "Chemia"],
    ["żarówka", "Inne"],
    ["", "Inne"],
  ])("%s -> %s", (name, section) => {
    expect(guessDepartment(name)).toBe(section);
  });
});

describe("guessSection", () => {
  it("keeps the guess when the household has that department", () => {
    expect(guessSection("ser", DEFAULT_SECTIONS)).toBe("Nabiał");
  });

  it("puts a department the household does not have under Inne", () => {
    expect(guessSection("ser", ["Chemia", "Inne", "Pieczywo"])).toBe("Inne");
  });

  it("uses the last department when there is no Inne", () => {
    expect(guessSection("ser", ["Chemia", "Pieczywo"])).toBe("Pieczywo");
    expect(guessSection("żarówka", ["Chemia", "Pieczywo"])).toBe("Pieczywo");
  });
});

describe("new items", () => {
  it("capitalises the trimmed name", () => {
    expect(capitalise("  ser żółty ")).toBe("Ser żółty");
    expect(capitalise("łosoś")).toBe("Łosoś");
    expect(capitalise("")).toBe("");
  });

  it("makes the row values of a new item", () => {
    expect(newShopItem(" ser ", " 2 szt. ", "Nabiał", "p2")).toEqual({
      name: "Ser",
      quantity: "2 szt.",
      section: "Nabiał",
      bought: false,
      addedBy: "p2",
    });
  });

  it("offers the household departments and keeps an old one of the item", () => {
    expect(sectionOptions(["Chemia", "Inne"], "Inne")).toEqual(["Chemia", "Inne"]);
    expect(sectionOptions(["Chemia", "Inne"], "Nabiał")).toEqual(["Chemia", "Inne", "Nabiał"]);
    expect(sectionOptions(["Chemia", "Inne"], "")).toEqual(["Chemia", "Inne"]);
  });
});

describe("shopGroups", () => {
  it("groups items to buy in the order of the departments, items in the added order", () => {
    const items = [
      item("cheese", "Nabiał"),
      item("bread", "Pieczywo"),
      item("milk", "Nabiał"),
      item("soap", "Chemia", true),
    ];
    expect(shopGroups(items, DEFAULT_SECTIONS)).toEqual([
      { section: "Pieczywo", items: [items[1]] },
      { section: "Nabiał", items: [items[0], items[2]] },
    ]);
  });

  it("follows the order from the sheet settings", () => {
    const items = [item("a", "Nabiał"), item("b", "Chemia")];
    const groups = shopGroups(items, ["Chemia", "Nabiał", "Inne"]);
    expect(groups.map((group) => group.section)).toEqual(["Chemia", "Nabiał"]);
  });

  it("shows an unknown department under Inne", () => {
    const items = [item("a", "Inne"), item("b", "Alkohole"), item("c", "")];
    expect(shopGroups(items, ["Nabiał", "Inne"])).toEqual([{ section: "Inne", items }]);
  });

  it("gives an unknown department its own last group when there is no Inne", () => {
    const items = [item("a", "Alkohole"), item("b", "Nabiał"), item("c", "")];
    expect(shopGroups(items, ["Nabiał", "Chemia"])).toEqual([
      { section: "Nabiał", items: [items[1]] },
      { section: "Chemia", items: [items[2]] },
      { section: "Alkohole", items: [items[0]] },
    ]);
  });

  it("is empty when everything is bought", () => {
    expect(shopGroups([item("a", "Nabiał", true)], DEFAULT_SECTIONS)).toEqual([]);
  });
});

describe("shopSubtitle", () => {
  it.each([
    [0, "Wszystko kupione"],
    [1, "1 rzecz do kupienia"],
    [3, "3 rzeczy do kupienia"],
    [7, "7 rzeczy do kupienia"],
    [22, "22 rzeczy do kupienia"],
  ])("%i -> %s", (left, text) => {
    expect(shopSubtitle(left)).toBe(text);
  });
});
