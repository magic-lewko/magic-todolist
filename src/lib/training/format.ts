/** No-break space: keeps a number on the line of its unit. */
export const NB = " ";

export interface PluralForms {
  /** 1: "seria" */
  one: string;
  /** 2-4, 22-24, ...: "serie" */
  few: string;
  /** 0, 5-21, 25-31, ...: "serii" */
  many: string;
}

/** 10000 -> "10 000" (Polish groups use a no-break space). */
export const formatNumber = (n: number): string => n.toLocaleString("pl-PL");

/** Polish plural: 1 seria, 2-4 serie, 5-21 serii, 22-24 serie, ... */
export function pluralWord(n: number, forms: PluralForms): string {
  if (n === 1) return forms.one;
  const ones = n % 10;
  const tens = n % 100;
  return ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? forms.few : forms.many;
}

/** A number and its word: "3 serie". */
export const count = (n: number, forms: PluralForms): string =>
  `${formatNumber(n)}${NB}${pluralWord(n, forms)}`;

/** Fills {name} slots in a text: fill("{n} kg", { n: "40" }) -> "40 kg". */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** 82.5 -> "82,5"; no groups, it also goes into inputs. */
export const formatKg = (kg: number): string =>
  kg.toLocaleString("pl-PL", { maximumFractionDigits: 2, useGrouping: false });

/** Rounds to hundredths, so 0.1 + 0.2 stays 0.3. */
export const round2 = (n: number): number => Math.round(n * 100) / 100;

/** A number typed in a field ("82,5"), or null when it is empty or wrong. */
export function parseAmount(text: string, whole: boolean): number | null {
  const clean = text.trim().replace(",", ".");
  const n = Number(clean);
  if (!clean || !Number.isFinite(n) || n < 0) return null;
  return whole ? Math.min(999, Math.round(n)) : Math.min(1000, round2(n));
}
