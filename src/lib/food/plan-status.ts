import type { IsoDate } from "../types.ts";
import { texts } from "./data/texts.ts";
import { bookKinds, type BookDishes } from "./book.ts";
import { capital, count, fill, formatNumber, listText, nb } from "./format.ts";
import { ALL_KINDS, type Gap, type Menu } from "./menu.ts";
import type { Member } from "./model.ts";
import { lastDay } from "./plan-dates.ts";
import { memberName, shortDate } from "./view.ts";

/** The one line under the heading of a folded section of the plan. */

/** "2 osoby · razem 4500 kcal" */
export function whoStatus(members: readonly Member[]): string {
  const kcal = members.reduce((sum, member) => sum + member.kcal, 0);
  return `${count(members.length, texts.who.people)} · ${texts.who.total} ${formatNumber(kcal)}${nb}kcal`;
}

/** "Ciepłe 16 · sałatki 6 z 8 · śniadania osobne" */
export function dishesStatus(menu: Menu, own: boolean): string {
  return ALL_KINDS.map((kind, i) => {
    if (kind === "breakfast" && own) return texts.dishes.status.own;
    const n = menu[kind].length;
    const all = menu.all[kind].length;
    const word = texts.dishes.status[kind];
    return `${i ? word : capital(word)} ${n === all ? n : fill(texts.dishes.of, { n, all })}`;
  }).join(" · ");
}

/** "Ola bez 2 produktów · Może brakować wapnia." */
export function eatsStatus(members: readonly Member[], skipped: number, missing: Gap[]): string {
  if (!skipped) return texts.foods.all;
  const people =
    members.length > 1
      ? members
          .map((member, i) => ({ member, i }))
          .filter(({ member }) => member.skip.length)
          .map(({ member, i }) =>
            fill(texts.foods.personWithout, {
              name: memberName(member.name, i),
              count: count(member.skip.length, texts.foods.without),
            }),
          )
      : [fill(texts.foods.withoutLabel, { count: count(skipped, texts.foods.without) })];
  const lack = missing.length
    ? [fill(texts.foods.missing, { list: listText(missing.map((gap) => gap.nutrient.of)) })]
    : [];
  return [...people, ...lack].join(" · ");
}

/** "9 gru - 7 sty · 30 dni" */
export function whenStatus(start: IsoDate, length: number, eatDays: number): string {
  const span = `${shortDate(start)} - ${shortDate(lastDay(start, length))}`;
  return `${span} · ${count(eatDays, texts.when.days)}`;
}

/** "22 dania ciepłe, 5 sałatek i 15 śniadań" */
export function bookList(book: BookDishes): string {
  return listText(
    bookKinds
      .filter((kind) => book[kind].length)
      .map((kind) => count(book[kind].length, texts.book.forms[kind])),
  );
}
