import { plural } from "../text.ts";
import type { ShopItem } from "../types.ts";
import { buyText, type Line } from "./amounts.ts";
import { capital, plainSpaces } from "./format.ts";

/** "Dodaj do Zakupów": the lines of a Jedzonko list as products of the household's shopping list. */

export interface NewProduct {
  name: string;
  quantity: string;
}

function sameName(name: string): string {
  return plainSpaces(name).trim().replace(/\s+/g, " ").toLocaleLowerCase("pl-PL");
}

/**
 * The lines not yet ticked in Jedzonko, as products with the amount to buy. A product already on
 * the list and not bought yet (same name, any case) is left out, and so is a second line of it.
 */
export function productsToAdd(
  lines: readonly Line[],
  ticked: ReadonlySet<string>,
  onList: readonly ShopItem[],
): NewProduct[] {
  const taken = new Set(onList.filter((item) => !item.bought).map((item) => sameName(item.name)));
  const products: NewProduct[] = [];
  for (const line of lines) {
    if (ticked.has(line.id)) continue;
    const name = capital(plainSpaces(line.food.name).trim());
    if (taken.has(sameName(name))) continue;
    taken.add(sameName(name));
    products.push({ name, quantity: plainSpaces(buyText(line.food, line.grams)) });
  }
  return products;
}

/** "Dodano 3 produkty do Zakupów". */
export function addedMessage(count: number): string {
  return `Dodano ${plural(count, "produkt", "produkty", "produktów")} do Zakupów`;
}
