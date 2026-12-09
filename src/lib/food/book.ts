import {
  bookBox,
  bookStock,
  measures,
  soldBy,
  type BookItem,
  type BookKind,
  type BookRecipe,
} from "./data/book.ts";
import type { Breakfast, Dish, FromBook } from "./data/dishes.ts";
import { foods, isFood, type Food, type Per } from "./data/foods.ts";
import { addGrams, macros, type Macros } from "./macros.ts";

/**
 * Recipes from the private book as the app's dishes: a box or a breakfast of about as many kcal as
 * the app's own, whatever the book's portion. Foods the app knows go in `per`, so they swap and add
 * up like any other; the rest bring their share of the book's macros along.
 */

export interface BookDishes {
  warm: Dish[];
  salad: Dish[];
  breakfast: Breakfast[];
}

export const NO_BOOK: BookDishes = { warm: [], salad: [], breakfast: [] };

export const bookKinds: BookKind[] = ["warm", "salad", "breakfast"];

/** Foods only the book has, by their "x:..." id. They come with the recipes, in memory only. */
const bookFoods = new Map<string, Food>();

function unknownFood(id: string): Food {
  return { name: id, short: id, list: "pantry", per100: [0, 0, 0, 0], buy: "g" };
}

/** A food of the app, or one from the book. */
export function foodOf(id: string): Food {
  if (isFood(id)) return foods[id];
  return bookFoods.get(id) ?? unknownFood(id);
}

export function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function measureUnit(item: BookItem): Food["use"] {
  const words = item.measure ? measures[item.measure.unit] : undefined;
  if (!item.measure || !words) return undefined;
  return { size: item.grams / item.measure.n, forms: words };
}

/** A food of the book as the lists show it: in the packs a shop sells, else as the book counts. */
function bookFood(item: BookItem): Food {
  const unit = measureUnit(item);
  const stock = bookStock[slug(item.name)] ?? {};
  const sold = unit && item.measure && soldBy.includes(item.measure.unit) ? unit : "g";
  return {
    name: stock.name ?? item.name,
    short: `${item.name.charAt(0).toLowerCase()}${item.name.slice(1)}`,
    list: item.list ?? "pantry",
    per100: [0, 0, 0, 0],
    buy: stock.buy ?? sold,
    use: unit,
    staple: item.staple,
  };
}

interface Parts {
  per: Per;
  extra: Record<string, number>;
  units: FromBook["measures"];
}

function addItem(item: BookItem, share: number, parts: Parts): void {
  const grams = item.grams * share;
  const food = item.food;
  const id = food && isFood(food) ? food : `x:${slug(item.name)}`;
  if (item.measure && measures[item.measure.unit])
    parts.units[id] = { unit: item.measure.unit, size: item.grams / item.measure.n };
  if (food && isFood(food)) {
    addGrams(parts.per, food, grams);
    return;
  }
  if (!bookFoods.has(id)) bookFoods.set(id, bookFood(item));
  parts.extra[id] = (parts.extra[id] ?? 0) + grams;
}

/** What the book's own foods add to the ones the app knows. */
function restOf(recipe: BookRecipe, share: number, known: Macros): FromBook["rest"] {
  const { kcal, protein, fat, carbs } = recipe.portion;
  return [
    Math.max(0, kcal * share - known.kcal),
    Math.max(0, protein * share - known.protein),
    Math.max(0, fat * share - known.fat),
    Math.max(0, carbs * share - known.carbs),
  ];
}

function partsOf(recipe: BookRecipe): { per: Per; book: FromBook } {
  const share = bookBox[recipe.kind] / recipe.portion.kcal;
  const parts: Parts = { per: {}, extra: {}, units: {} };
  for (const item of recipe.items) addItem(item, share, parts);
  const book: FromBook = {
    page: recipe.page,
    extra: parts.extra,
    rest: restOf(recipe, share, macros(parts.per)),
    measures: parts.units,
    notes: recipe.notes ?? [],
  };
  return { per: parts.per, book };
}

function breakfastOf(recipe: BookRecipe, per: Per, book: FromBook): Breakfast {
  const make = recipe.make ?? (/nocn/i.test(recipe.name) ? "evening" : "morning");
  return { id: recipe.id, name: recipe.name, per, make, how: "", steps: recipe.steps, book };
}

export function bookDishes(recipes: readonly BookRecipe[]): BookDishes {
  const out: BookDishes = { warm: [], salad: [], breakfast: [] };
  for (const recipe of recipes) {
    const { per, book } = partsOf(recipe);
    if (recipe.kind === "breakfast") out.breakfast.push(breakfastOf(recipe, per, book));
    else
      out[recipe.kind].push({ id: recipe.id, name: recipe.name, per, steps: recipe.steps, book });
  }
  return out;
}
