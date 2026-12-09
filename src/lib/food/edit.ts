import type { IsoDate } from "../types.ts";
import type { FoodId } from "./data/foods.ts";
import { DEFAULT_SHAKE } from "./data/shakes.ts";
import { swapKey } from "./cooking.ts";
import type { Kind } from "./menu.ts";
import { PLAN_LIST, type CustomShake, type Member, type Saved, type ShakeSwap } from "./model.ts";
import { clampKcal, isBoxes, newId } from "./saved-read.ts";
import { swapId } from "./shakes.ts";

/** The changes the screens make to the saved plan. Each one changes `s` in place. */

function toggled<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function memberOf(s: Saved, id: string): Member | undefined {
  return s.members.find((member) => member.id === id);
}

function without(record: Readonly<Record<string, string>>, drop: (key: string) => boolean) {
  return Object.fromEntries(Object.entries(record).filter(([key]) => !drop(key)));
}

export function addMember(s: Saved): void {
  s.members.push({ id: newId(), name: "", kcal: 2000, skip: [], hidden: [] });
}

export function removeMember(s: Saved, id: string): void {
  s.members = s.members.filter((member) => member.id !== id);
  s.shakeSwaps = s.shakeSwaps.filter((swap) => swap.member !== id);
}

export function setKcal(s: Saved, id: string, kcal: number): void {
  const member = memberOf(s, id);
  if (member && Number.isFinite(kcal)) member.kcal = clampKcal(kcal);
}

/** 0: the app picks the boxes a day. */
export function setBoxes(s: Saved, id: string, boxes: number): void {
  const member = memberOf(s, id);
  if (!member) return;
  if (isBoxes(boxes)) member.boxes = boxes;
  else delete member.boxes;
}

/** A new first day is a new plan: its list starts unticked. */
export function setStart(s: Saved, start: IsoDate): void {
  if (start === s.start) return;
  s.start = start;
  s.checked = s.checked.filter((key) => !key.startsWith(`${PLAN_LIST}:`));
}

export function toggleDay(s: Saved, day: IsoDate): void {
  s.off = toggled(s.off, day);
}

/** Turns many days on or off at once. */
export function setDays(s: Saved, days: readonly IsoDate[], eat: boolean): void {
  const off = new Set(s.off);
  for (const day of days) {
    if (eat) off.delete(day);
    else off.add(day);
  }
  s.off = [...off];
}

/** A dish for one cooking; a member's own breakfast with their id. */
export function swapDish(s: Saved, cooking: IsoDate, kind: Kind, dish: string, member?: string) {
  s.swaps = { ...s.swaps, [swapKey(cooking, kind, member)]: dish };
}

/** Many dishes at once, like a random menu. */
export function swapAll(s: Saved, swaps: Record<string, string>): void {
  s.swaps = { ...s.swaps, ...swaps };
}

/** These cookings go back to the dishes in turn. */
export function unswap(s: Saved, cookings: readonly IsoDate[]): void {
  s.swaps = without(s.swaps, (key) => cookings.includes(key.split(":")[0]));
}

export function toggleCheck(s: Saved, key: string): void {
  s.checked = toggled(s.checked, key);
}

export function clearChecks(s: Saved, keys: readonly string[]): void {
  s.checked = s.checked.filter((key) => !keys.includes(key));
}

/** A food in or out for one member. */
export function toggleFood(s: Saved, member: string, food: FoodId): void {
  const found = memberOf(s, member);
  if (found) found.skip = toggled(found.skip, food);
}

export function eatAll(s: Saved, member: string): void {
  const found = memberOf(s, member);
  if (found) found.skip = [];
}

/** "warm:gyros" in or out of the menu; with a member, their own breakfast. */
export function toggleDish(s: Saved, key: string, member?: string): void {
  const found = member ? memberOf(s, member) : undefined;
  if (found) found.hidden = toggled(found.hidden, key);
  else s.hidden = toggled(s.hidden, key);
}

export function showAllDishes(s: Saved): void {
  s.hidden = [];
  for (const member of s.members) member.hidden = [];
}

/** Leaves out every dish but these, also from own breakfasts. */
export function keepOnly(s: Saved, keys: readonly string[], all: readonly string[]): void {
  s.hidden = all.filter((key) => !keys.includes(key));
  for (const member of s.members)
    member.hidden = s.hidden.filter((key) => key.startsWith("breakfast:"));
}

/** The dish's own base drops the pick. */
export function setBase(s: Saved, key: string, base: FoodId, own: FoodId | undefined): void {
  const rest = Object.fromEntries(Object.entries(s.bases).filter(([name]) => name !== key));
  s.bases = base === own ? rest : { ...rest, [key]: base };
}

export function fold(s: Saved, section: string, folded: boolean): void {
  if (folded === s.folded.includes(section)) return;
  s.folded = toggled(s.folded, section);
}

/** A shake made up on this phone, new or changed. */
export function saveShake(s: Saved, shake: CustomShake): void {
  s.shakes = [...s.shakes.filter((item) => item.id !== shake.id), shake];
}

/** A shake that is gone leaves the swaps and the shake block too. */
export function removeShake(s: Saved, id: string): void {
  s.shakes = s.shakes.filter((shake) => shake.id !== id);
  s.shakeSwaps = s.shakeSwaps.filter((swap) => swap.shake !== id);
  if (s.blockShake === id) s.blockShake = DEFAULT_SHAKE;
}

/** One shake per person, day and meal: a new one takes the place of the old. */
export function setShakeSwap(s: Saved, swap: ShakeSwap): void {
  s.shakeSwaps = [...s.shakeSwaps.filter((item) => swapId(item) !== swapId(swap)), swap];
}

export function removeShakeSwap(s: Saved, swap: ShakeSwap): void {
  s.shakeSwaps = s.shakeSwaps.filter((item) => swapId(item) !== swapId(swap));
}

export function setBlockShake(s: Saved, id: string): void {
  s.blockShake = id;
}
