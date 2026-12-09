import type { BookItem, BookRecipe } from "./data/book.ts";
import type { Make } from "./data/dishes.ts";
import { isFood } from "./data/foods.ts";
import { bookKinds } from "./book.ts";
import { amount, isRecord, isText, records, strings } from "./saved-read.ts";

/** The opened recipe book, read with care: a recipe the app cannot use is left out. */

const MAKES: Make[] = ["morning", "evening", "ahead"];

function measureOf(x: unknown): BookItem["measure"] {
  if (!isRecord(x) || !isText(x.unit)) return undefined;
  const n = amount(x.n);
  return n ? { n, unit: x.unit } : undefined;
}

function itemOf(x: Record<string, unknown>): BookItem | null {
  const grams = amount(x.grams);
  if (!isText(x.name) || grams === null) return null;
  const item: BookItem = { name: x.name.trim(), grams };
  const measure = measureOf(x.measure);
  if (measure) item.measure = measure;
  if (typeof x.food === "string" && isFood(x.food)) item.food = x.food;
  if (x.list === "fresh" || x.list === "pantry") item.list = x.list;
  if (x.staple === true) item.staple = true;
  return item;
}

function portionOf(x: unknown): BookRecipe["portion"] | null {
  const raw = isRecord(x) ? x : {};
  const kcal = amount(raw.kcal);
  if (!kcal) return null;
  return {
    kcal,
    protein: amount(raw.protein) ?? 0,
    fat: amount(raw.fat) ?? 0,
    carbs: amount(raw.carbs) ?? 0,
  };
}

function extrasOf(x: Record<string, unknown>): Pick<BookRecipe, "page" | "notes" | "make"> {
  const extras: Pick<BookRecipe, "page" | "notes" | "make"> = {};
  const page = amount(x.page);
  if (page) extras.page = page;
  const notes = strings(x.notes).filter(isText);
  if (notes.length) extras.notes = notes;
  const make = MAKES.find((option) => option === x.make);
  if (make) extras.make = make;
  return extras;
}

function recipeOf(x: Record<string, unknown>): BookRecipe | null {
  const kind = bookKinds.find((option) => option === x.kind);
  const portion = portionOf(x.portion);
  if (!isText(x.id) || !isText(x.name) || !kind || !portion) return null;
  const items = records(x.items)
    .map(itemOf)
    .filter((item) => item !== null);
  const steps = strings(x.steps).filter(isText);
  if (!items.length || !steps.length) return null;
  return { id: x.id, kind, name: x.name.trim(), portion, items, steps, ...extrasOf(x) };
}

/** The recipes of the book for this app, or null when the text holds none. */
export function readRecipes(text: string): BookRecipe[] | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (!isRecord(raw) || raw.app !== "jedzonko" || raw.kind !== "recipes") return null;
    const list = records(raw.recipes)
      .map(recipeOf)
      .filter((recipe) => recipe !== null);
    return list.length ? list : null;
  } catch {
    return null;
  }
}
