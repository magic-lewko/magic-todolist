import {
  breakfasts,
  salads,
  snacks,
  warmDishes,
  type BlockId,
  type Breakfast,
  type Dish,
} from "./data/dishes.ts";
import { isFood, nutrients, type FoodId, type Nutrient, type Per } from "./data/foods.ts";
import type { BookDishes } from "./book.ts";
import { baseFor, fit, noSnacksFor, withBase, type Fitted } from "./fit.ts";

/** The dishes that fit the foods you eat and that you keep, and the minerals they may miss. */

export type DishKind = "warm" | "salad";
export type Kind = DishKind | "breakfast";

export const DISH_KINDS: DishKind[] = ["warm", "salad"];
export const ALL_KINDS: Kind[] = ["warm", "salad", "breakfast"];

/** "warm:gyros": a dish in the saved choices. */
export function kindKey(kind: Kind, id: string): string {
  return `${kind}:${id}`;
}

export interface Prefs {
  /** Foods someone does not eat: the shared dishes go without them. */
  skip: ReadonlySet<FoodId>;
  /** "warm:gyros": dishes left out of the menu. */
  hidden: ReadonlySet<string>;
  /** "warm:gyros" -> the base picked instead of the dish's own. */
  bases: Readonly<Record<string, FoodId>>;
  /** Dishes from the book, mixed in with the app's own. */
  book: BookDishes;
  /** The shake of the shake block. */
  shake: Per;
}

export interface KindList<T> {
  /** Those in the menu, in their turn. */
  list: Fitted<T>[];
  /** Every one as it would be made, also those left out. */
  all: Fitted<T>[];
  /** None fits, so all of them stay, short of a food. */
  short: boolean;
}

export interface Menu {
  warm: Fitted<Dish>[];
  salad: Fitted<Dish>[];
  breakfast: Fitted<Breakfast>[];
  all: { warm: Fitted<Dish>[]; salad: Fitted<Dish>[]; breakfast: Fitted<Breakfast>[] };
  /** Kinds where no dish fits, so all of them stay, short of a food. */
  short: Kind[];
  /** Snacks made of an unticked food. */
  noSnacks: Set<BlockId>;
  /** Every food the menu can use. */
  uses: Set<FoodId>;
}

/** Dishes from the book mix in evenly with the app's own, so both come up soon in the turn. */
function blend<T>(own: readonly T[], more: readonly T[]): T[] {
  const place = (i: number, n: number) => (i + 0.5) / n;
  return [
    ...own.map((dish, i) => ({ dish, at: place(i, own.length), from: 0 })),
    ...more.map((dish, i) => ({ dish, at: place(i, more.length), from: 1 })),
  ]
    .sort((a, b) => a.at - b.at || a.from - b.from)
    .map((item) => item.dish);
}

/** Dishes left out stay out, unless that leaves none of a kind; with none fitting, all stay. */
function keep<T extends { id: string }>(
  all: Fitted<T>[],
  kind: Kind,
  hidden: ReadonlySet<string>,
): KindList<T> {
  const fitting = all.filter((dish) => dish.fits);
  if (!fitting.length) return { all, list: all, short: true };
  const kept = fitting.filter((dish) => !hidden.has(kindKey(kind, dish.id)));
  return { all, list: kept.length ? kept : fitting, short: false };
}

/** The breakfasts of everyone together, or of one person on their own. */
export function breakfastsFor(
  skip: ReadonlySet<FoodId>,
  hidden: ReadonlySet<string>,
  book: BookDishes,
): KindList<Breakfast> {
  const all = blend(breakfasts, book.breakfast).map((dish) => fit(dish, skip));
  return keep(all, "breakfast", hidden);
}

function usedFoods(dishes: { per: Per }[], noSnacks: Set<BlockId>, shake: Per): Set<FoodId> {
  const made = { ...snacks, shake };
  const snackPers = (["shake", "nuts", "banana"] as const)
    .filter((id) => !noSnacks.has(id))
    .map((id) => made[id]);
  const uses = new Set<FoodId>();
  for (const per of [...dishes.map((dish) => dish.per), ...snackPers]) {
    for (const id of Object.keys(per)) if (isFood(id)) uses.add(id);
  }
  return uses;
}

export function menuFor({ skip, hidden, bases, book, shake }: Prefs): Menu {
  const cook = (kind: DishKind) => (dish: Dish) =>
    fit(withBase(dish, baseFor(dish, bases[kindKey(kind, dish.id)], skip)), skip);
  const warm = keep(blend(warmDishes, book.warm).map(cook("warm")), "warm", hidden);
  const salad = keep(blend(salads, book.salad).map(cook("salad")), "salad", hidden);
  const breakfast = breakfastsFor(skip, hidden, book);
  const kinds = { warm, salad, breakfast };
  const noSnacks = noSnacksFor(skip, shake);
  return {
    warm: warm.list,
    salad: salad.list,
    breakfast: breakfast.list,
    all: { warm: warm.all, salad: salad.all, breakfast: breakfast.all },
    short: ALL_KINDS.filter((kind) => kinds[kind].short),
    noSnacks,
    uses: usedFoods([...warm.list, ...salad.list, ...breakfast.list], noSnacks, shake),
  };
}

export interface Gap {
  nutrient: Nutrient;
  /** Its sources the menu still uses. */
  left: FoodId[];
  /** "none": no source left; "fewer": half of them or less. */
  level: "none" | "fewer" | "ok";
}

function levelOf(left: number, all: number): Gap["level"] {
  if (left === 0) return "none";
  return left * 2 <= all ? "fewer" : "ok";
}

/** How the menu covers the minerals and vitamins it can run short of. */
export function gaps(menu: Menu): Gap[] {
  return nutrients.map((nutrient) => {
    const left = nutrient.sources.filter((id) => menu.uses.has(id));
    return { nutrient, left, level: levelOf(left.length, nutrient.sources.length) };
  });
}
