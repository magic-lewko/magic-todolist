import type { FieldValues } from "./protocol.ts";
import { plural } from "./text.ts";
import type { PersonId, ShopItem } from "./types.ts";

/** The shopping list: departments guessed from the name and items grouped in the order of the shop. */

export const OTHER_SECTION = "Inne";

/** Words from the mock: the first rule that matches wins, so "papier do pieczenia" is not "Chemia". */
const GUESS: readonly [RegExp, string][] = [
  [
    /papier do piecz|makaron|ryż|kasz|mąk|cukier|kaw|herbat|olej|oliw|przypraw|sól|konserw|płatk|miód|dżem/i,
    "Spiżarnia",
  ],
  [/mlek|^ser|ser |jogurt|masł|śmietan|twaróg|jaj|kefir/i, "Nabiał"],
  [/chleb|bułk|bagiet|rogal/i, "Pieczywo"],
  [
    /jabł|banan|pomidor|ogór|ziemniak|cebul|marchew|sałat|cytryn|pomarańcz|mandaryn|papryk|czosn|gruszk|winogr/i,
    "Warzywa i owoce",
  ],
  [/kurczak|mięs|szynk|kiełbas|ryb|łosoś|indyk|wołow|wieprz/i, "Mięso i ryby"],
  [/lody|mrożon|pierogi/i, "Mrożonki"],
  [/płyn|proszek|kapsułk|papier toal|ręcznik|gąbk|worki|szampon|mydł|pasta do zęb/i, "Chemia"],
];

/** The department the name suggests, from the default list; "Inne" when no word matches. */
export function guessDepartment(name: string): string {
  const text = `${name.trim()} `;
  return GUESS.find(([pattern]) => pattern.test(text))?.[1] ?? OTHER_SECTION;
}

/** Where items of an unknown department go: "Inne" when the household has it, else its last department. */
export function fallbackSection(sections: readonly string[]): string {
  if (sections.includes(OTHER_SECTION)) return OTHER_SECTION;
  return sections.at(-1) ?? OTHER_SECTION;
}

/** The guess, but only a department the household has (Ustawienia, "dzialy"). */
export function guessSection(name: string, sections: readonly string[]): string {
  const guess = guessDepartment(name);
  return sections.includes(guess) ? guess : fallbackSection(sections);
}

/** "ser żółty" -> "Ser żółty". */
export function capitalise(name: string): string {
  const text = name.trim();
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** The values of a new row on the list, added by `me`. */
export function newShopItem(
  name: string,
  quantity: string,
  section: string,
  me: PersonId,
): FieldValues {
  return { name: capitalise(name), quantity: quantity.trim(), section, bought: false, addedBy: me };
}

/** The departments to choose from; a department the household no longer has stays at the end. */
export function sectionOptions(sections: readonly string[], current: string): string[] {
  return sections.includes(current) || current === "" ? [...sections] : [...sections, current];
}

export interface ShopGroup {
  section: string;
  items: ShopItem[];
}

/** The group an item is shown in: an unknown department goes under "Inne", or keeps its own name. */
function groupOf(section: string, sections: readonly string[]): string {
  if (sections.includes(section)) return section;
  if (sections.includes(OTHER_SECTION) || section === "") return fallbackSection(sections);
  return section;
}

/** Items still to buy, by department in the order of the shop, each in the order they were added. */
export function shopGroups(items: readonly ShopItem[], sections: readonly string[]): ShopGroup[] {
  const groups = new Map<string, ShopItem[]>(sections.map((section) => [section, []]));
  for (const item of items) {
    if (item.bought) continue;
    const section = groupOf(item.section, sections);
    const group = groups.get(section) ?? [];
    groups.set(section, [...group, item]);
  }
  return [...groups]
    .filter(([, list]) => list.length > 0)
    .map(([section, list]) => ({ section, items: list }));
}

/** "1 rzecz do kupienia", "7 rzeczy do kupienia", "Wszystko kupione". */
export function shopSubtitle(left: number): string {
  if (left === 0) return "Wszystko kupione";
  return `${plural(left, "rzecz", "rzeczy", "rzeczy")} do kupienia`;
}
