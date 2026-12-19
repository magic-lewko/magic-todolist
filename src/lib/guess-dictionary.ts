import { fallbackSection, guessDepartment, OTHER_SECTION } from "./shop.ts";

/**
 * Where a product goes on the shopping list, from common Polish words. Only departments the
 * household has are chosen.
 */

/** Products the department words of shop.ts do not know yet. */
const MORE_PRODUCTS: readonly [RegExp, string][] = [
  [
    /pieczark|brokuł|brokul|kapust|awokado|śliwk|sliwk|truskawk|malin|borówk|borowk|kiwi|szpinak|rzodkiew|seler|pietruszk|koperek|cukini|bakłażan|kalafior|ananas|arbuz|melon|grejpfrut|limonk|natk|szczypior|rukol|kukurydz|groszek|fasolk/i,
    "Warzywa i owoce",
  ],
  [/kajzerk|chałk|chalk|tost|pita|tortill|grahamk|pieczyw/i, "Pieczywo"],
  [
    /mozzarell|feta|parmezan|serek|serki|maślank|maslank|skyr|mleczn|ricott|mascarpone|margaryn/i,
    "Nabiał",
  ],
  [
    /parówk|parowk|boczek|salami|pierś|piers|filet|mielon|tuńczyk|tunczyk|dorsz|krewetk|pasztet|kabanos|schab|karkówk|karkowk|udk|skrzydeł|wędlin|wedlin/i,
    "Mięso i ryby",
  ],
  [/frytk|lody|pizza mroż|warzywa na patelni|mrożon|mrozon/i, "Mrożonki"],
  [
    /kakao|czekolad|orzech|fasol|soczewic|ciecierzyc|pesto|ketchup|majonez|musztard|sos|ocet|drożdż|drozdz|bułka tart|chips|chrupk|ciastk|herbatnik|wafl|rodzynk|woda|wody|sok|napój|napoj|piwo|wino|przecier|passata|kukurydza w puszce|tuńczyk w puszce|sezam|siemi|bulion|mleko kokos/i,
    "Spiżarnia",
  ],
  [
    /tabletki do zmyw|zmywark|domestos|folia|foli|chusteczk|pieluch|dezodorant|żel pod|zel pod|odżywk|odzywk|wybielacz|kostka do wc|papier toalet|papieru toalet|torebki|reklamówk|patyczk|wacik|podpaski|tampon|krem|płatki kosmet/i,
    "Chemia",
  ],
];

const fromList = (list: readonly [RegExp, string][], text: string) =>
  list.find(([pattern]) => pattern.test(text))?.[1] ?? null;

/** The department of a product: shop.ts words first, then more products; "Inne" when unknown. */
export function productDepartment(name: string): string {
  const known = guessDepartment(name);
  if (known !== OTHER_SECTION) return known;
  return fromList(MORE_PRODUCTS, `${name.trim()} `) ?? OTHER_SECTION;
}

/** The department among the household's own; an unknown one goes to "Inne" (or its last). */
export function shopSection(name: string, sections: readonly string[]): string {
  const department = productDepartment(name);
  return sections.includes(department) ? department : fallbackSection(sections);
}
