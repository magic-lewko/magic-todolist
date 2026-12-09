import type { BookDishes } from "./book.ts";
import { boxesPerDay } from "./boxes.ts";
import { cookingsBetween, type Choices, type Cooking } from "./cooking.ts";
import { noSnacksFor } from "./fit.ts";
import { breakfastsFor, menuFor } from "./menu.ts";
import type { Saved } from "./model.ts";
import { lastDay } from "./plan-dates.ts";
import { shakeOf, withShakeSwaps } from "./shakes.ts";

/** What a family saved, turned into its menu, its choices and its cookings. */

export type Setup = Pick<
  Saved,
  "members" | "hidden" | "bases" | "own" | "off" | "swaps" | "shakes" | "blockShake"
>;

/**
 * The menu and the choices of a plan. The shared dishes go without what anyone does not eat; own
 * breakfasts without only what that person does not.
 */
export function planFor(s: Setup, book: BookDishes) {
  const skip = new Set(s.members.flatMap((member) => member.skip));
  const shake = shakeOf(s.blockShake, s.shakes).per;
  const menu = menuFor({ skip, hidden: new Set(s.hidden), bases: s.bases, book, shake });
  const own = s.own && s.members.length > 1;
  const ownBreakfasts = s.members.map((member) =>
    breakfastsFor(new Set(member.skip), new Set(member.hidden), book),
  );
  const breakfastLists = ownBreakfasts.map((mine) => (own ? mine.list : menu.breakfast));
  const noSnacks = s.members.map((member) => noSnacksFor(new Set(member.skip), shake));
  const autoBoxes = s.members.map((member, i) =>
    boxesPerDay(member.kcal, menu, breakfastLists[i], noSnacks[i], shake),
  );
  const choices: Choices = {
    members: s.members,
    off: new Set(s.off),
    swaps: s.swaps,
    menu,
    boxes: s.members.map((member, i) => member.boxes ?? autoBoxes[i]),
    own,
    breakfasts: breakfastLists,
    noSnacks,
    shake,
  };
  return { skip, menu, own, ownBreakfasts, autoBoxes, choices };
}

export type Planned = ReturnType<typeof planFor>;

/** Every cooking of the plan, with the shakes that take the place of meals. */
export function planCookings(
  s: Pick<Saved, "start" | "length" | "members" | "shakes" | "shakeSwaps">,
  choices: Choices,
): Cooking[] {
  const byId = (id: string) => shakeOf(id, s.shakes);
  return cookingsBetween(s.start, lastDay(s.start, s.length), choices).map((cooking) =>
    withShakeSwaps(cooking, s.shakeSwaps, s.members, byId),
  );
}

/** Dishes in random order: each once before any comes back, never the same twice in a row. */
export function randomDishes<T>(list: readonly T[], times: number, random = Math.random): T[] {
  const picks: T[] = [];
  let round: T[] = [];
  while (picks.length < times && list.length) {
    if (!round.length) round = shuffled(list, random, picks.at(-1));
    const next = round.shift();
    if (next !== undefined) picks.push(next);
  }
  return picks;
}

/** A new round in random order that does not open with the dish the last one closed on. */
function shuffled<T>(list: readonly T[], random: () => number, last: T | undefined): T[] {
  const round = [...list];
  for (let i = round.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [round[i], round[j]] = [round[j], round[i]];
  }
  if (round.length > 1 && round[0] === last) round.push(...round.splice(0, 1));
  return round;
}
