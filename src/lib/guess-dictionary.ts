import { fallbackSection, guessDepartment, OTHER_SECTION } from "./shop.ts";
import type { BudgetLimit } from "./types.ts";

/**
 * Where a product goes on the shopping list and which budget category an expense has, from
 * common Polish words. Only departments and categories the household has are chosen.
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

/** Expense words, the first match wins: food before transport, so "uber eats" is food. */
const SPEND: readonly [RegExp, string][] = [
  [
    /biedronk|lidl|żabk|zabk|kaufland|auchan|carrefour|netto|dino|stokrotk|lewiatan|aldi|intermarche|polomarket|spar|piekarn|pizz|obiad|kolacj|śniadani|sniadani|restaurac|kebab|mcdonald|maczek|kfc|burger|sushi|kawiarn|glovo|pyszne|wolt|uber ?eats|spożyw|spozyw|warzywniak|zakupy/i,
    "Jedzenie",
  ],
  [
    /kino|netflix|koncert|spotify|hbo|disney|teatr|muzeum|steam|playstation|xbox|gra |gry|książk|ksiazk|basen|siłowni|silowni|wycieczk|bilet do kina|empik/i,
    "Rozrywka",
  ],
  [
    /aptek|lekarz|dentyst|leki|lek |przychodni|badani|okulist|fizjo|rehabilit|szczepi|luxmed|medicover|enel|witamin/i,
    "Zdrowie",
  ],
  [
    /prąd|prad|gaz |gazu|czynsz|internet|telefon|abonament|rachun|opłat|oplat|ubezpiecz|rata|kredyt|podatek|śmieci|smieci/i,
    "Rachunki",
  ],
  [
    /buty|but |kurtk|spodnie|sukienk|koszul|bluz|sweter|swetr|skarpet|ciuch|zara|h&m|reserved|ccc|sinsay|deichmann|czapk|rękawicz|rekawicz/i,
    "Ubrania",
  ],
  [
    /ikea|castorama|leroy|obi |jysk|mebl|pościel|posciel|ręcznik|recznik|naczyni|żarów|zarow|farb|narzędzi|narzedzi|rossmann|hebe|pepco|action|środki czyst|srodki czyst|remont/i,
    "Dom",
  ],
  [
    /paliw|benzyn|diesel|orlen|lotos|shell|circle k|bilet|uber|bolt|taxi|taksówk|taksowk|parking|autostrad|pkp|intercity|mpk|ztm|myjni|mechanik|opon|warsztat/i,
    "Transport",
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

/** The budget category the words suggest, only among the household's; else its first one. */
export function spendCategory(text: string, budget: readonly BudgetLimit[]): string {
  const names = budget.map((line) => line.category);
  const words = ` ${text.trim().toLowerCase()} `;
  const known = SPEND.filter(([, category]) => names.includes(category));
  return fromList(known, words) ?? names[0] ?? OTHER_SECTION;
}
