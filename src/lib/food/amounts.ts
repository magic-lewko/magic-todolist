import { measures, soldBy } from "./data/book.ts";
import { bases, type FromBook } from "./data/dishes.ts";
import { foodGroups, isFood, type Food, type ListId, type Per } from "./data/foods.ts";
import { foodOf } from "./book.ts";
import { gramsOf, type Cooking } from "./cooking.ts";
import { formatNumber, nb, pluralWord } from "./format.ts";

/** The amounts to buy and to cook: kilograms, packs, spoons and pieces. */

/** Rounds up, but 2500.0000001 g stays 2.5 kg. */
function ceilTo(x: number, step: number): number {
  return Math.ceil(x / step - 1e-9) * step;
}

function countOf(grams: number, unit: NonNullable<Food["use"]>): string {
  const n = Math.max(1, Math.ceil(grams / unit.size - 1e-9));
  return `${formatNumber(n)}${nb}${pluralWord(n, unit.forms)}`;
}

/** What to buy: "1,7 kg", "3 paczki", "15 szt.", "250 g". */
export function buyText(food: Food, grams: number): string {
  if (food.buy === "kg" || (food.buy === "g" && grams >= 1000)) {
    const kg = ceilTo(grams / 1000, 0.1).toLocaleString("pl-PL", { maximumFractionDigits: 1 });
    return `${kg}${nb}kg`;
  }
  if (food.buy === "g") return `${formatNumber(ceilTo(grams, grams < 50 ? 5 : 10))}${nb}g`;
  return countOf(grams, food.buy);
}

/** What a recipe uses: spoons, bags and eggs where it counts them so. */
export function useText(food: Food, grams: number): string {
  return food.use ? countOf(grams, food.use) : buyText(food, grams);
}

/** Grams as they are weighed: "30 g", "2,5 g". */
export function gramsText(grams: number): string {
  return `${grams.toLocaleString("pl-PL", { maximumFractionDigits: 1 })}${nb}g`;
}

export interface Line {
  /** A FoodId, or "x:..." for a food from the book. */
  id: string;
  food: Food;
  grams: number;
}

/** In the order of the list of foods; the shopping lists keep it too. */
const ORDER: string[] = foodGroups.flatMap((group) => group.foods);

/** The foods of one list, in the order of the foods, then those from the book by name. */
export function shopping(need: ReadonlyMap<string, number>, list: ListId): Line[] {
  const extra = [...need.keys()]
    .filter((id) => !isFood(id))
    .sort((a, b) => foodOf(a).name.localeCompare(foodOf(b).name, "pl"));
  return [...ORDER, ...extra]
    .map((id) => ({ id, food: foodOf(id), grams: need.get(id) ?? 0 }))
    .filter((line) => line.food.list === list && !line.food.staple && line.grams > 0);
}

/** Spoons and handfuls count well only up to about 10. */
const LOOSE = new Set(["łyżka", "łyżeczka", "szczypta", "garść", "szklanka"]);

type Measure = FromBook["measures"][string];

/** An app food the way its list counts it, or null when the book's measure says it better. */
function ownUse(food: Food, grams: number): Food | null {
  const { buy, use } = food;
  const short = (size: number) => grams / size <= 10.5;
  if (buy === "kg" || (use && (!LOOSE.has(use.forms.one) || short(use.size)))) return food;
  if (typeof buy === "object" && buy.forms === measures.Sztuka) return { ...food, use: buy };
  return null;
}

/** A food only the book has, counted as the book counts it where a shop sells it so. */
function bookOnlyUse(food: Food, measure: Measure | undefined): Food | null {
  if (measure?.unit === "Opakowanie" && typeof food.buy === "object")
    return { ...food, use: food.buy };
  if (measure && soldBy.includes(measure.unit))
    return { ...food, use: { size: measure.size, forms: measures[measure.unit] } };
  return null;
}

/**
 * A recipe from the book counts a food the way the shopping list does where that list counts
 * pieces or packs, so the two say the same; else in a spoon while that makes a short count, else
 * by weight.
 */
function bookUse(id: string, food: Food, measure: Measure | undefined, grams: number): Food {
  const own = isFood(id);
  const fitting = own ? ownUse(food, grams) : bookOnlyUse(food, measure);
  if (fitting) return fitting;
  const kitchen = measure && !soldBy.includes(measure.unit) && !(own && id in bases);
  if (kitchen && grams / measure.size <= 10.5)
    return { ...food, use: { size: measure.size, forms: measures[measure.unit] } };
  return { ...food, use: undefined, buy: "g" };
}

/** A dish's foods for a number of boxes, in recipe order: the app's, then the book's. */
export function recipeLines(dish: { per: Per; book?: FromBook }, boxes: number): Line[] {
  return gramsOf(dish).map(([id, grams]) => {
    const food = foodOf(id);
    const all = grams * boxes;
    const counted = dish.book ? bookUse(id, food, dish.book.measures[id], all) : food;
    return { id, food: counted, grams: all };
  });
}

/** Adds up what a plan's cookings need. */
export function totalNeed(cookings: readonly Cooking[]): Map<string, number> {
  const sum = new Map<string, number>();
  for (const cooking of cookings) {
    for (const [id, grams] of cooking.need) sum.set(id, (sum.get(id) ?? 0) + grams);
  }
  return sum;
}
