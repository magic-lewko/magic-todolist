import type { FieldValues } from "./protocol.ts";
import type { BudgetLimit, Expense, IsoDate, PersonId } from "./types.ts";

/**
 * The household budget: expenses typed by hand and monthly limits per category. Money is whole
 * grosze (1 zł = 100), so sums never pick up float errors. Limits are whole złote.
 */

export type Month = string;

export const DEFAULT_BUDGET: readonly BudgetLimit[] = [
  { category: "Jedzenie", limit: 200_000 },
  { category: "Dom", limit: 50_000 },
  { category: "Rachunki", limit: 100_000 },
  { category: "Transport", limit: 50_000 },
  { category: "Zdrowie", limit: 30_000 },
  { category: "Ubrania", limit: 30_000 },
  { category: "Rozrywka", limit: 40_000 },
  { category: "Inne", limit: 30_000 },
];

const MAX_AMOUNT = 100_000_000;
const AMOUNT = /^(\d{1,7})(?:[.,](\d{1,2}))?$/;
const SPACES = /\s/g;
const LIMIT = /^(.+?)\s+(\d[\d\s]*)\s*(?:zł)?$/i;

/** "45", "45,9", "45.90", "1 234,50 zł" -> grosze; null when it is not a positive amount. */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/zł|pln/gi, "").replace(SPACES, "");
  const match = AMOUNT.exec(clean);
  if (!match) return null;
  const grosze = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return grosze > 0 && grosze <= MAX_AMOUNT ? grosze : null;
}

/** 4590 -> "45,90", 2000 -> "20": the form for the sheet and for an input. */
export function amountText(grosze: number): string {
  const whole = Math.floor(grosze / 100);
  const cents = grosze % 100;
  return cents === 0 ? String(whole) : `${whole},${String(cents).padStart(2, "0")}`;
}

const NBSP = String.fromCharCode(160);

/** 459000 -> "4 590 zł", 4590 -> "45,90 zł", with non-breaking spaces. */
export function formatAmount(grosze: number): string {
  const whole = String(Math.floor(grosze / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  const cents = grosze % 100;
  const number = cents === 0 ? whole : `${whole},${String(cents).padStart(2, "0")}`;
  return `${number}${NBSP}zł`;
}

export const monthOf = (date: IsoDate): Month => date.slice(0, 7);

export function shiftMonth(month: Month, by: number): Month {
  const [year, number] = month.split("-").map(Number);
  const index = year * 12 + number - 1 + by;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

const MONTH_NAMES = [
  "Styczeń",
  "Luty",
  "Marzec",
  "Kwiecień",
  "Maj",
  "Czerwiec",
  "Lipiec",
  "Sierpień",
  "Wrzesień",
  "Październik",
  "Listopad",
  "Grudzień",
];

/** "Grudzień 2026" */
export function monthTitle(month: Month): string {
  const [year, number] = month.split("-").map(Number);
  return `${MONTH_NAMES[number - 1]} ${year}`;
}

/** "Jedzenie 2000, Dom 500, Prezenty" from Ustawienia "budzet"; the default list when empty. */
export function parseBudget(text: string): BudgetLimit[] {
  const limits = new Map<string, number>();
  for (const part of text.split(/[,;\n]/)) {
    const entry = part.trim();
    if (entry === "") continue;
    const match = LIMIT.exec(entry);
    const category = match ? match[1].trim() : entry;
    const limit = match ? Number(match[2].replace(SPACES, "")) * 100 : 0;
    if (!limits.has(category)) limits.set(category, Math.min(limit, MAX_AMOUNT));
  }
  if (limits.size === 0) return DEFAULT_BUDGET.map((line) => ({ ...line }));
  return [...limits].map(([category, limit]) => ({ category, limit }));
}

/** The text of Ustawienia "budzet": "Jedzenie 2000, Dom 500, Prezenty". */
export function formatBudget(limits: readonly BudgetLimit[]): string {
  return limits
    .map(({ category, limit }) => (limit > 0 ? `${category} ${Math.round(limit / 100)}` : category))
    .join(", ");
}

export interface CategoryLine {
  category: string;
  spent: number;
  limit: number;
}

export interface MonthSummary {
  spent: number;
  limit: number;
  categories: CategoryLine[];
  byPerson: { person: PersonId; spent: number }[];
  expenses: Expense[];
}

function sumBy<T>(items: readonly T[], key: (item: T) => string, amount: (item: T) => number) {
  const sums = new Map<string, number>();
  for (const item of items) sums.set(key(item), (sums.get(key(item)) ?? 0) + amount(item));
  return sums;
}

/** Newest day first; on one day the row added last comes first. */
export function monthExpenses(expenses: readonly Expense[], month: Month): Expense[] {
  return expenses
    .map((expense, index) => ({ expense, index }))
    .filter(({ expense }) => monthOf(expense.date) === month)
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.index - a.index)
    .map(({ expense }) => expense);
}

/** The month at a glance: categories with a limit first (in their order), then the others. */
export function monthSummary(
  expenses: readonly Expense[],
  limits: readonly BudgetLimit[],
  month: Month,
): MonthSummary {
  const list = monthExpenses(expenses, month);
  const spentBy = sumBy(
    list,
    (item) => item.category,
    (item) => item.amount,
  );
  const known = new Set(limits.map((line) => line.category));
  const categories: CategoryLine[] = [
    ...limits.map(({ category, limit }) => ({
      category,
      limit,
      spent: spentBy.get(category) ?? 0,
    })),
    ...[...spentBy]
      .filter(([category]) => !known.has(category))
      .map(([category, spent]) => ({ category, spent, limit: 0 })),
  ];
  const paid = sumBy(
    list.filter((item) => item.paidBy !== null),
    (item) => item.paidBy ?? "",
    (item) => item.amount,
  );
  return {
    spent: list.reduce((total, item) => total + item.amount, 0),
    limit: limits.reduce((total, line) => total + line.limit, 0),
    categories,
    byPerson: [...paid].map(([person, spent]) => ({ person, spent })),
    expenses: list,
  };
}

export interface ExpenseDay {
  date: IsoDate;
  total: number;
  items: Expense[];
}

/** Expenses of a month grouped by day, newest first (the input comes from monthExpenses). */
export function expenseDays(list: readonly Expense[]): ExpenseDay[] {
  const days: ExpenseDay[] = [];
  for (const item of list) {
    const last = days.at(-1);
    if (last?.date === item.date) {
      last.items.push(item);
      last.total += item.amount;
    } else days.push({ date: item.date, total: item.amount, items: [item] });
  }
  return days;
}

/** Share of the limit for a bar, 0 to 1; a category without a limit shows a full quiet bar. */
export function share(spent: number, limit: number): number {
  if (limit <= 0) return spent > 0 ? 1 : 0;
  return Math.min(spent / limit, 1);
}

/** "Zostało 1 240 zł", "Ponad limit o 240 zł", or "Wydano 300 zł" without limits. */
export function leftText(spent: number, limit: number): string {
  if (limit <= 0) return `Wydano ${formatAmount(spent)}`;
  if (spent > limit) return `Ponad limit o ${formatAmount(spent - limit)}`;
  return `Zostało ${formatAmount(limit - spent)}`;
}

export interface NewExpense {
  date: IsoDate;
  amount: number;
  category: string;
  note: string;
  paidBy: PersonId;
}

/** The values of a new row in "Wydatki", added by `me`. */
export function newExpense(expense: NewExpense, me: PersonId): FieldValues {
  return { ...expense, note: expense.note.trim(), addedBy: me };
}
