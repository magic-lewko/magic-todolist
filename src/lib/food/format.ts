/** Polish numbers and words for Jedzonko: a no-break space between a number and its unit. */

export const nb = "\u00a0";

export interface PluralForms {
  /** 1: "box" */
  one: string;
  /** 2-4, 22-24: "boxy" */
  few: string;
  /** 0, 5-21, 25-31: "boxów" */
  many: string;
}

export function forms(one: string, few: string, many: string): PluralForms {
  return { one, few, many };
}

/** The word only: pluralWord(3, boxes) -> "boxy". */
export function pluralWord(n: number, words: PluralForms): string {
  if (n === 1) return words.one;
  const ones = n % 10;
  const tens = n % 100;
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? words.few : words.many;
}

/** 10000 -> "10 000". */
export function formatNumber(n: number): string {
  return n.toLocaleString("pl-PL");
}

/** "3 boxy", the number and its word never split across lines. */
export function count(n: number, words: PluralForms): string {
  return `${formatNumber(n)}${nb}${pluralWord(n, words)}`;
}

/** fill("{n} zł", { n: 400 }) -> "400 zł". */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/** "wapnia, cynku i witaminy B12". */
export function listText(items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} i${nb}${items.at(-1) ?? ""}`;
}

export function capital(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Plain spaces, for text that leaves Jedzonko (the shared shopping list). */
export function plainSpaces(text: string): string {
  return text.replace(/\u00a0/g, " ");
}
