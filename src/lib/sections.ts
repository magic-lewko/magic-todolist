/** Shop departments in the order of a shop, as in the mock. The sheet can change it (Ustawienia, "dzialy"). */
export const DEFAULT_SECTIONS: readonly string[] = [
  "Warzywa i owoce",
  "Pieczywo",
  "Nabiał",
  "Mięso i ryby",
  "Spiżarnia",
  "Mrożonki",
  "Chemia",
  "Inne",
];

/** "Warzywa i owoce, Pieczywo, …" from the sheet; the default order when empty. */
export function parseSections(text: string): string[] {
  const sections = text
    .split(",")
    .map((section) => section.trim())
    .filter((section) => section !== "");
  return sections.length > 0 ? [...new Set(sections)] : [...DEFAULT_SECTIONS];
}
