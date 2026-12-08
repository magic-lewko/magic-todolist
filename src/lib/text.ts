/** Polish plural: plural(1, "rzecz", "rzeczy", "rzeczy") -> "1 rzecz". */
export function plural(count: number, one: string, few: string, many: string): string {
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  let word = many;
  if (count === 1) word = one;
  else if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) word = few;
  return `${count} ${word}`;
}
