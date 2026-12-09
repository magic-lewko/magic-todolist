import type { IsoDate } from "../types.ts";
import type { FoodId, Per } from "./data/foods.ts";

/** What Jedzonko keeps on this phone: the plan, its people and the shakes. */

export interface Member {
  id: string;
  name: string;
  kcal: number;
  /** Boxes a day this person wants; none: the app picks. */
  boxes?: number;
  /** Foods this person does not eat. The shared dishes go without what anyone does not eat. */
  skip: FoodId[];
  /** "breakfast:skyr": breakfasts this person leaves out, when everyone has their own. */
  hidden: string[];
}

/** The meal a shake can take the place of. */
export type Meal = "breakfast" | "box";

/** One meal of one person on one day, replaced by a glass of a shake. */
export interface ShakeSwap {
  day: IsoDate;
  member: string;
  meal: Meal;
  shake: string;
}

/** A shake someone made up: grams of foods from the list in one glass. */
export interface CustomShake {
  id: string;
  name: string;
  per: Per;
}

export interface Saved {
  members: Member[];
  /** The plan's first day, always a cooking day. */
  start: IsoDate;
  /** Days in the plan, across months. */
  length: number;
  /** Days nobody eats from the boxes. Every other day counts. */
  off: IsoDate[];
  /** swapKey() -> dish id picked instead of the turn's one. */
  swaps: Record<string, string>;
  /** "2026-12-06:chicken" on a cooking list, "plan:rice" on the plan's list. */
  checked: string[];
  /** Everyone has their own breakfast, not one for all. */
  own: boolean;
  /** "warm:gyros": dishes left out of the menu. */
  hidden: string[];
  /** "warm:gyros" -> the base picked instead of the dish's own. */
  bases: Record<string, FoodId>;
  /** Sections of the plan shown only by their heading. */
  folded: string[];
  shakes: CustomShake[];
  shakeSwaps: ShakeSwap[];
  /** The shake the day planner's shake block uses. */
  blockShake: string;
}

export const FOOD_TABS = ["plan", "cook", "shop", "shakes"] as const;
export type FoodTab = (typeof FOOD_TABS)[number];

/** Ticks on the list for the whole plan start with this. */
export const PLAN_LIST = "plan";
