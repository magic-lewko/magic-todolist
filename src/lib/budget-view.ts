import { formatAmount, type CategoryLine, type Month } from "./budget.ts";
import { plural } from "./text.ts";

/**
 * The texts of the quiet Budżet screen: one big number on top, a line under it, the categories
 * as "320 z 1 000" and the link to the month's expenses.
 */

const NBSP = String.fromCharCode(160);

const MONTHS_IN = [
  "styczniu",
  "lutym",
  "marcu",
  "kwietniu",
  "maju",
  "czerwcu",
  "lipcu",
  "sierpniu",
  "wrześniu",
  "październiku",
  "listopadzie",
  "grudniu",
];

/** Whole złote with non-breaking spaces: 4321 -> "4 321". */
export function wholeZl(zl: number): string {
  return String(zl).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

export interface Headline {
  amount: string;
  over: boolean;
  under: string;
}

/**
 * The big number and the line under it. What is left rounds down and what is over rounds up, so
 * the number never promises more than there is.
 */
export function headline(spent: number, limit: number): Headline {
  const spentText = formatAmount(spent);
  if (limit <= 0) {
    return {
      amount: wholeZl(Math.round(spent / 100)),
      over: false,
      under: "wydane w tym miesiącu, bez limitów",
    };
  }
  const limitText = formatAmount(limit);
  if (spent > limit) {
    return {
      amount: wholeZl(Math.ceil((spent - limit) / 100)),
      over: true,
      under: `ponad limit ${limitText}, wydane ${spentText}`,
    };
  }
  return {
    amount: wholeZl(Math.floor((limit - spent) / 100)),
    over: false,
    under: `zostało z ${limitText}, wydane ${spentText}`,
  };
}

/** "320 z 1 000", or "156" for a category without a limit; whole złote. */
export function categoryText(line: CategoryLine): string {
  const spent = wholeZl(Math.round(line.spent / 100));
  return line.limit > 0 ? `${spent} z ${wholeZl(Math.round(line.limit / 100))}` : spent;
}

/** "6 wydatków w grudniu", "1 wydatek w maju", "Brak wydatków w lutym". */
export function expensesLink(count: number, month: Month): string {
  const name = MONTHS_IN[Number(month.slice(5, 7)) - 1];
  if (count === 0) return `Brak wydatków w ${name}`;
  return `${plural(count, "wydatek", "wydatki", "wydatków")} w ${name}`;
}
