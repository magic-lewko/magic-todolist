import { describe, expect, test } from "vitest";
import type { ShopItem } from "../types.ts";
import { foods } from "./data/foods.ts";
import type { Line } from "./amounts.ts";
import { addedMessage, productsToAdd } from "./to-shop.ts";

const line = (id: keyof typeof foods, grams: number): Line => ({ id, food: foods[id], grams });

const onList = (name: string, bought = false): ShopItem => ({
  id: `s-${name}`,
  name,
  quantity: "",
  section: "Inne",
  bought,
  addedBy: "p1",
});

describe("Dodaj do Zakupów", () => {
  test("produkty z ilością do kupienia, bez twardych spacji", () => {
    const products = productsToAdd([line("chicken", 1700), line("rice", 900)], new Set(), []);
    expect(products).toEqual([
      { name: "Filet lub polędwiczki z kurczaka", quantity: "1,7 kg" },
      { name: "Ryż w woreczkach, 4 × 100 g", quantity: "3 paczki" },
    ]);
  });

  test("pomija odhaczone w Jedzonku i te, które są już na liście i nie kupione", () => {
    const lines = [
      line("chicken", 1000),
      line("banana", 240),
      line("milk", 2000),
      line("eggs", 300),
    ];
    const products = productsToAdd(lines, new Set(["chicken"]), [
      onList("BANANY"),
      onList("Mleko 2%, 1 l", true),
    ]);
    expect(products.map((product) => product.name)).toEqual(["Mleko 2%, 1 l", "Jajka, 10 szt."]);
  });

  test("ten sam produkt dwa razy w jednym dodaniu trafia na listę raz", () => {
    const products = productsToAdd([line("banana", 120), line("banana", 240)], new Set(), []);
    expect(products).toEqual([{ name: "Banany", quantity: "1 szt." }]);
  });

  test("komunikat z odmianą", () => {
    expect(addedMessage(1)).toBe("Dodano 1 produkt do Zakupów");
    expect(addedMessage(3)).toBe("Dodano 3 produkty do Zakupów");
    expect(addedMessage(12)).toBe("Dodano 12 produktów do Zakupów");
  });
});
