import { forms as f, type PluralForms } from "../format.ts";
import type { FoodId, Per } from "./foods.ts";

/**
 * Meal prep ordered like catering: every Sunday (for Sun-Tue) and Wednesday (for Wed-Sat) one
 * cooking makes a warm dish and a salad; salads only for its first days, warm boxes after. Dishes,
 * breakfasts and snacks turn over, so a month has variety. A day is counted in blocks (breakfast,
 * box, shake, nuts, banana), never weighed. Most dishes have a base (rice, kasza, pasta) you can
 * change.
 */

export interface Dish {
  id: string;
  /** {with} is the base: "Kurczak gyros z {with}" -> "z ryżem". */
  name: string;
  per: Per;
  /** {cook} and {Cook} say how to make the base, {base} names it. */
  steps: string[];
  /** The part you can change: rice, kasza, pasta, couscous, potatoes. */
  base?: FoodId;
  book?: FromBook;
}

/** What a dish from the private recipe book brings along. */
export interface FromBook {
  /** The page of the recipe. */
  page?: number;
  /** Grams in one box of foods only the book has, by their "x:..." id. */
  extra: Record<string, number>;
  /** kcal, protein, fat, carbs those foods add to one box. */
  rest: [number, number, number, number];
  /** The book's measure of a food, by id: "Łyżka" of 10 g. */
  measures: Record<string, { unit: string; size: number }>;
  notes: string[];
}

export interface Base {
  /** "Kurczak gyros z ryżem" */
  with: string;
  /** "Do boxów: ryż po równo" */
  name: string;
  /** "W tym czasie ryż w woreczkach, 15 minut." */
  cook: string;
}

/** The bases a dish can take instead of its own, as many kcal of it. */
export const bases: Partial<Record<FoodId, Base>> = {
  rice: {
    with: "ryżem",
    name: "ryż",
    cook: "ryż w\u00a0woreczkach, 15\u00a0minut.",
  },
  buckwheat: {
    with: "kaszą gryczaną",
    name: "kasza",
    cook: "kasza gryczana w\u00a0woreczkach, 15\u00a0minut.",
  },
  bulgur: {
    with: "kaszą bulgur",
    name: "kasza",
    cook: "kasza bulgur w\u00a0woreczkach, 15\u00a0minut.",
  },
  pasta: {
    with: "makaronem",
    name: "makaron",
    cook: "makaron, tyle minut, ile na paczce. Odcedź.",
  },
  couscous: {
    with: "kuskusem",
    name: "kuskus",
    cook: "kuskus w\u00a0misce zalej wrzątkiem na 1\u00a0cm nad kaszę i\u00a0przykryj na 5\u00a0minut.",
  },
  potatoes: {
    with: "ziemniakami",
    name: "ziemniaki",
    cook: "ziemniaki mini w\u00a0osolonej wodzie, 20\u00a0minut. Odcedź.",
  },
};

/**
 * Warm dishes go in turn, so 16 cookings in 8 weeks never repeat one. Every box is about 550-720
 * kcal with 40-60 g of protein; 1/6 kg of meat per box means 6 boxes from 1 kg. All of them keep
 * 3-4 days and heat up well.
 */
export const warmDishes: Dish[] = [
  {
    id: "gyros",
    name: "Kurczak gyros z\u00a0{with}",
    base: "rice",
    per: { chicken: 167, vegMix: 150, rice: 100, oil: 10, gyros: 2.5 },
    steps: [
      "Piekarnik na 200°C, blacha z\u00a0papierem do pieczenia.",
      "Na blachę kurczak, warzywa prosto z\u00a0paczki, oliwa i\u00a0gyros. Wymieszaj rękami.",
      "30\u00a0minut w\u00a0piekarniku. W\u00a0tym czasie {cook}",
      "Do boxów: {base} po równo, na to reszta.",
    ],
  },
  {
    id: "chili",
    name: "Chili con carne z\u00a0{with}",
    base: "rice",
    per: { mince: 125, kidneyBeans: 120, cannedTomatoes: 100, rice: 100, chili: 2.5 },
    steps: [
      "Mielone do dużego garnka. 8\u00a0minut na średnim ogniu, rozbijaj łyżką.",
      "Fasola bez zalewy, pomidory z\u00a0puszki i\u00a0przyprawa. 15\u00a0minut na małym ogniu.",
      "W\u00a0tym czasie {cook}",
      "Do boxów: {base} po równo, na to chili.",
    ],
  },
  {
    id: "teriyaki",
    name: "Kurczak teriyaki z\u00a0brokułami i\u00a0{with}",
    base: "rice",
    per: { chicken: 167, broccoli: 150, rice: 100, soy: 15, honey: 10, oil: 5 },
    steps: [
      "Piekarnik na 200°C, blacha z\u00a0papierem do pieczenia.",
      "Na blachę kurczak, brokuły prosto z\u00a0paczki i\u00a0oliwa. 25\u00a0minut. W\u00a0tym czasie {cook}",
      "W\u00a0kubku wymieszaj sos sojowy z\u00a0miodem. Polej blachę i\u00a0jeszcze 5\u00a0minut.",
      "Do boxów: {base} po równo, na to reszta.",
    ],
  },
  {
    id: "bolognese",
    name: "Sos bolognese z\u00a0{with}",
    base: "pasta",
    per: { mince: 167, passata: 167, pasta: 100, herbs: 2 },
    steps: [
      "Mielone do dużego garnka. 8\u00a0minut na średnim ogniu, rozbijaj łyżką.",
      "Passata i\u00a0oregano. 10\u00a0minut na małym ogniu.",
      "W\u00a0tym czasie {cook}",
      "Do boxów: {base} po równo, na to sos.",
    ],
  },
  {
    id: "potatoes",
    name: "Kurczak z\u00a0ziemniakami i\u00a0fasolką",
    per: { chicken: 167, potatoes: 333, beans: 150, oil: 10, paprika: 2.5 },
    steps: [
      "Piekarnik na 200°C, blacha z\u00a0papierem do pieczenia.",
      "Ziemniaki umyj i\u00a0przekrój na pół. Na blachę z\u00a0oliwą i\u00a0połową przyprawy, 15\u00a0minut.",
      "Dołóż kurczaka, fasolkę i\u00a0resztę przyprawy. Wymieszaj, jeszcze 25\u00a0minut.",
      "Do boxów po równo.",
    ],
  },
  {
    id: "curry",
    name: "Kokosowe curry z\u00a0kurczakiem i\u00a0{with}",
    base: "rice",
    per: { chicken: 167, coconut: 100, vegMix: 100, rice: 100, curry: 2.5 },
    steps: [
      "Do dużego garnka kurczak, warzywa prosto z\u00a0paczki, mleczko kokosowe i\u00a0curry.",
      "Zagotuj i\u00a020\u00a0minut na małym ogniu, pod przykryciem.",
      "W\u00a0tym czasie {cook}",
      "Do boxów: {base} po równo, na to curry.",
    ],
  },
  {
    id: "mexican",
    name: "Miska meksykańska z\u00a0kurczakiem i\u00a0{with}",
    base: "rice",
    per: { chicken: 167, mexMix: 150, rice: 100, oil: 10, chili: 2.5 },
    steps: [
      "Piekarnik na 200°C, blacha z\u00a0papierem do pieczenia.",
      "Na blachę kurczak, mieszanka prosto z\u00a0paczki, oliwa i\u00a0przyprawa. Wymieszaj.",
      "30\u00a0minut w\u00a0piekarniku. W\u00a0tym czasie {cook}",
      "Do boxów: {base} po równo, na to reszta.",
    ],
  },
  {
    id: "turkey",
    name: "Indyk z\u00a0pieczarkami i\u00a0{with}",
    base: "buckwheat",
    per: { turkey: 167, mushrooms: 150, cream: 50, buckwheat: 100, oil: 5, paprika: 2 },
    steps: [
      "Duża patelnia albo garnek, oliwa. Indyk 8\u00a0minut, mieszaj.",
      "Pieczarki prosto z\u00a0paczki i\u00a0przyprawa. 10\u00a0minut. W\u00a0tym czasie {cook}",
      "Śmietanka, wymieszaj, 2\u00a0minuty.",
      "Do boxów: {base} po równo, na to indyk.",
    ],
  },
  {
    id: "spinach",
    name: "Kurczak ze szpinakiem i\u00a0{with}",
    base: "pasta",
    per: { chicken: 167, spinach: 150, cream: 50, pasta: 90, oil: 5, paprika: 2 },
    steps: [
      "Duża patelnia albo garnek, oliwa. Kurczak 8\u00a0minut, mieszaj.",
      "Szpinak prosto z\u00a0paczki i\u00a0przyprawa, 8\u00a0minut. W\u00a0tym czasie {cook}",
      "Śmietanka, wymieszaj, 2\u00a0minuty.",
      "Do boxów: {base} po równo, na to kurczak ze szpinakiem.",
    ],
  },
  {
    id: "bake",
    name: "Zapiekanka z\u00a0makaronem, kurczakiem i\u00a0brokułami",
    per: { chicken: 167, broccoli: 120, passata: 120, pasta: 90, cheese: 25, herbs: 1 },
    steps: [
      "Piekarnik na 200°C. Makaron 3\u00a0minuty krócej, niż na paczce. Odcedź.",
      "W\u00a0dużym naczyniu do zapiekania: makaron, kurczak w\u00a0kostce, brokuły prosto z\u00a0paczki, passata i\u00a0oregano. Wymieszaj.",
      "Na wierzch mozzarella. 35\u00a0minut w\u00a0piekarniku.",
      "Do boxów po równo.",
    ],
  },
  {
    id: "fried",
    name: "Ryż smażony z\u00a0kurczakiem i\u00a0jajkiem",
    per: { chicken: 167, rice: 90, eggs: 55, peas: 120, soy: 15, oil: 5 },
    steps: [
      "Ryż w\u00a0woreczkach, 15\u00a0minut. Wysyp na blachę, niech odparuje.",
      "W\u00a0tym czasie duża patelnia, oliwa. Kurczak w\u00a0kostce 8\u00a0minut, mieszaj.",
      "Groszek z\u00a0marchewką prosto z\u00a0paczki, 5\u00a0minut. Wbij jajka i\u00a0mieszaj, aż się zetną.",
      "Ryż i\u00a0sos sojowy, 3\u00a0minuty, mieszaj. Do boxów po równo.",
    ],
  },
  {
    id: "goulash",
    name: "Gulasz z\u00a0indyka z\u00a0papryką i\u00a0{with}",
    base: "bulgur",
    per: { turkey: 167, peppers: 150, passata: 120, bulgur: 90, oil: 5, paprika: 2.5 },
    steps: [
      "Duży garnek, oliwa. Indyk 8\u00a0minut, mieszaj.",
      "Papryka prosto z\u00a0paczki, passata i\u00a0przyprawa. 20\u00a0minut na małym ogniu, pod przykryciem.",
      "W\u00a0tym czasie {cook}",
      "Do boxów: {base} po równo, na to gulasz.",
    ],
  },
  {
    id: "pork",
    name: "Polędwiczka z\u00a0batatami i\u00a0fasolką",
    per: { pork: 167, sweetPotatoes: 300, beans: 120, oil: 10, paprika: 2.5 },
    steps: [
      "Piekarnik na 200°C, blacha z\u00a0papierem do pieczenia.",
      "Bataty umyj i\u00a0pokrój w\u00a0kostkę, ze skórką. Na blachę z\u00a0oliwą i\u00a0połową przyprawy, 15\u00a0minut.",
      "Dołóż polędwiczkę w\u00a0plastrach, fasolkę prosto z\u00a0paczki i\u00a0resztę przyprawy. Wymieszaj, jeszcze 20\u00a0minut.",
      "Do boxów po równo.",
    ],
  },
  {
    id: "chinese",
    name: "Indyk po chińsku z\u00a0{with}",
    base: "rice",
    per: { turkey: 167, chineseMix: 150, rice: 90, soy: 15, honey: 10, oil: 5 },
    steps: [
      "Duża patelnia, oliwa. Indyk 8\u00a0minut, mieszaj. W\u00a0tym czasie {cook}",
      "Mieszanka prosto z\u00a0paczki, 8\u00a0minut.",
      "W\u00a0kubku wymieszaj sos sojowy z\u00a0miodem. Wlej i\u00a0mieszaj 2\u00a0minuty.",
      "Do boxów: {base} po równo, na to indyk.",
    ],
  },
  {
    id: "tunaPasta",
    name: "Tuńczyk w\u00a0sosie pomidorowym z\u00a0{with}",
    base: "pasta",
    per: { tuna: 120, passata: 150, pasta: 100, oil: 5, herbs: 1 },
    steps: [
      "{Cook}",
      "W\u00a0tym czasie do garnka passata, oliwa i\u00a0oregano. 5\u00a0minut na małym ogniu.",
      "Tuńczyk bez zalewy do sosu, wymieszaj widelcem.",
      "Do boxów: {base} po równo, na to sos.",
    ],
  },
  {
    id: "tikka",
    name: "Kurczak tikka masala z\u00a0{with}",
    base: "rice",
    per: { chicken: 167, passata: 120, spinach: 80, yogurt: 50, rice: 90, oil: 5, curry: 2.5 },
    steps: [
      "Duży garnek, oliwa. Kurczak i\u00a0curry, 8\u00a0minut, mieszaj. W\u00a0tym czasie {cook}",
      "Passata i\u00a0szpinak prosto z\u00a0paczki. 10\u00a0minut na małym ogniu.",
      "Zdejmij z\u00a0ognia i\u00a0wmieszaj jogurt.",
      "Do boxów: {base} po równo, na to kurczak w\u00a0sosie.",
    ],
  },
];

/** Salads go in their own turn. Leaves on top and the dressing at the bottom keep them fresh. */
export const salads: Dish[] = [
  {
    id: "tuna",
    name: "Sałatka z\u00a0tuńczykiem i\u00a0{with}",
    base: "pasta",
    per: { pasta: 80, tuna: 120, corn: 55, tomatoes: 83, yogurt: 50, leaves: 30, oil: 5 },
    steps: [
      "{Cook} Niech wystygnie.",
      "W\u00a0misce: {base}, tuńczyk i\u00a0kukurydza bez zalewy, jogurt, oliwa, sól i\u00a0pieprz.",
      "Do boxów po równo, na wierzch pomidorki i\u00a0mix sałat.",
    ],
  },
  {
    id: "greek",
    name: "Sałatka grecka z\u00a0kurczakiem i\u00a0{with}",
    base: "couscous",
    per: { chicken: 167, couscous: 70, tomatoes: 83, feta: 30, leaves: 30, oil: 10, herbs: 1 },
    steps: [
      "Kurczak na blachę z\u00a0oregano, 200°C, 20\u00a0minut. Może piec się obok dania ciepłego.",
      "{Cook} Niech wystygnie.",
      "W\u00a0misce: {base}, oliwa i\u00a0pokruszona feta. Wymieszaj.",
      "Do boxów po równo, na to kurczak, na wierzch pomidorki i\u00a0mix sałat.",
    ],
  },
  {
    id: "eggs",
    name: "Sałatka z\u00a0jajkiem, ciecierzycą i\u00a0{with}",
    base: "couscous",
    per: { eggs: 165, chickpeas: 120, couscous: 50, skyr: 50, tomatoes: 83, leaves: 30 },
    steps: [
      "Jajka do garnka z\u00a0zimną wodą. 10\u00a0minut od zagotowania, potem do zimnej wody.",
      "{Cook} Niech wystygnie.",
      "W\u00a0misce: {base}, ciecierzyca bez zalewy, skyr, sól i\u00a0pieprz.",
      "Do boxów po równo, jajka przekrojone na pół, na wierzch pomidorki i\u00a0mix sałat.",
    ],
  },
  {
    id: "rice",
    name: "Sałatka z\u00a0kurczakiem, kukurydzą i\u00a0{with}",
    base: "rice",
    per: { chicken: 167, rice: 100, corn: 55, kidneyBeans: 60, yogurt: 50, leaves: 30, chili: 1 },
    steps: [
      "Kurczak na blachę z\u00a0przyprawą, 200°C, 20\u00a0minut. Może piec się obok dania ciepłego.",
      "{Cook} Niech wystygnie.",
      "W\u00a0misce: {base}, kukurydza i\u00a0fasola bez zalewy, jogurt, sól i\u00a0pieprz.",
      "Do boxów po równo, na to kurczak, na wierzch mix sałat.",
    ],
  },
  {
    id: "pesto",
    name: "Sałatka z\u00a0kurczakiem, pesto i\u00a0{with}",
    base: "pasta",
    per: { chicken: 167, pasta: 80, pesto: 20, tomatoes: 83, leaves: 30 },
    steps: [
      "Kurczak na blachę, 200°C, 20\u00a0minut. Może piec się obok dania ciepłego.",
      "{Cook} Niech wystygnie.",
      "W\u00a0misce: {base}, kurczak w\u00a0kawałkach i\u00a0pesto. Wymieszaj.",
      "Do boxów po równo, na wierzch pomidorki i\u00a0mix sałat.",
    ],
  },
  {
    id: "sushi",
    name: "Sushi bowl z\u00a0tuńczykiem i\u00a0{with}",
    base: "rice",
    per: { rice: 90, tuna: 120, eggs: 55, cucumber: 100, corn: 55, soy: 15 },
    steps: [
      "{Cook} Niech wystygnie.",
      "Jajka do garnka z\u00a0zimną wodą. 10\u00a0minut od zagotowania, potem do zimnej wody.",
      "Ogórek pokrój w\u00a0półplasterki.",
      "Do boxów: {base}, tuńczyk i\u00a0kukurydza bez zalewy, ogórek i\u00a0jajko przekrojone na pół. Polej sosem sojowym.",
    ],
  },
  {
    id: "ham",
    name: "Sałatka z\u00a0szynką, groszkiem i\u00a0{with}",
    base: "pasta",
    per: { pasta: 80, ham: 100, peas: 100, eggs: 55, yogurt: 50 },
    steps: [
      "Jajka do garnka z\u00a0zimną wodą, 10\u00a0minut od zagotowania. Na ostatnie 3\u00a0minuty dosyp groszek. Odcedź, jajka do zimnej wody.",
      "{Cook} Niech wystygnie.",
      "W\u00a0misce: {base}, groszek, szynka w\u00a0paskach, jogurt, sól i\u00a0pieprz.",
      "Do boxów po równo, na wierzch jajka przekrojone na pół.",
    ],
  },
  {
    id: "tzatziki",
    name: "Sałatka z\u00a0kurczakiem, ogórkiem i\u00a0{with}",
    base: "bulgur",
    per: { chicken: 167, bulgur: 70, cucumber: 100, yogurt: 75, tomatoes: 83, oil: 5, paprika: 1 },
    steps: [
      "Kurczak na blachę z\u00a0oliwą i\u00a0przyprawą, 200°C, 20\u00a0minut. Może piec się obok dania ciepłego.",
      "{Cook} Niech wystygnie.",
      "Ogórek zetrzyj na tarce. Wymieszaj z\u00a0jogurtem, solą i\u00a0pieprzem.",
      "Do boxów: {base}, kurczak, sos z\u00a0ogórkiem, na wierzch pomidorki.",
    ],
  },
];

/**
 * When a breakfast is made: in the morning, the evening before (oats in a jar), or on the cooking
 * day (eggs boil with the dinner). Sandwiches made on Sunday for Tuesday are no good.
 */
export type Make = "morning" | "evening" | "ahead";

export interface Breakfast {
  id: string;
  name: string;
  per: Per;
  make: Make;
  /** How to put it together, one line. */
  how: string;
  /** A recipe from the book has steps instead. */
  steps?: string[];
  book?: FromBook;
}

/** Breakfasts need no cooking, one per cooking, or one for each person. */
export const breakfasts: Breakfast[] = [
  {
    id: "skyr",
    name: "Skyr z\u00a0płatkami i\u00a0bananem",
    per: { skyr: 150, oats: 50, banana: 120, peanut: 15 },
    make: "morning",
    how: "Kubek skyru, 5\u00a0łyżek płatków, pokrojony banan i\u00a0łyżka masła orzechowego.",
  },
  {
    id: "sandwiches",
    name: "Kanapki z\u00a0serkiem i\u00a0szynką",
    per: { bread: 105, cottage: 200, ham: 50, tomatoes: 83 },
    make: "morning",
    how: "3\u00a0kromki chleba, kubek serka wiejskiego, pół paczki szynki i\u00a0garść pomidorków.",
  },
  {
    id: "eggs",
    name: "Jajka na twardo z\u00a0chlebem",
    per: { eggs: 165, bread: 70, tomatoes: 83 },
    make: "ahead",
    how: "3\u00a0jajka ugotowane w\u00a0dniu gotowania (10\u00a0minut), 2\u00a0kromki chleba i\u00a0pomidorki.",
  },
  {
    id: "overnight",
    name: "Owsianka na zimno z\u00a0owocami",
    per: { oats: 60, milk: 250, skyr: 150, berries: 100, honey: 10 },
    make: "evening",
    how: "Wieczorem do słoika: 6\u00a0łyżek płatków, szklanka mleka, kubek skyru, 2\u00a0garście mrożonych owoców i\u00a0łyżeczka miodu. Wymieszaj, rano gotowe.",
  },
  {
    id: "wrap",
    name: "Tortille z\u00a0szynką i\u00a0mozzarellą",
    per: { tortilla: 120, ham: 50, cheese: 30, cucumber: 100 },
    make: "morning",
    how: "2\u00a0tortille, pół paczki szynki, garść tartej mozzarelli i\u00a0pokrojony ogórek. Zwiń, możesz podgrzać na suchej patelni.",
  },
  {
    id: "tuna",
    name: "Kanapki z\u00a0pastą z\u00a0tuńczyka",
    per: { bread: 105, tuna: 60, cottage: 100, cucumber: 100 },
    make: "morning",
    how: "Pół puszki tuńczyka wymieszaj z\u00a0pół kubka serka wiejskiego. Na 3\u00a0kromki chleba, na wierzch plasterki ogórka.",
  },
];

export type BlockId = "breakfast" | "box" | "shake" | "nuts" | "banana";

export interface Block {
  id: BlockId;
  forms: PluralForms;
}

/** In the order a day is read out: "1 śniadanie, 3 boxy, 1 szejk". */
export const blocks: Block[] = [
  { id: "breakfast", forms: f("śniadanie", "śniadania", "śniadań") },
  { id: "box", forms: f("box", "boxy", "boxów") },
  { id: "shake", forms: f("szejk", "szejki", "szejków") },
  { id: "nuts", forms: f("garść orzechów", "garście orzechów", "garści orzechów") },
  { id: "banana", forms: f("banan", "banany", "bananów") },
];

/** Snacks that stay the same. The shake block uses the shake picked in Szejki, else this one. */
export const snacks: Record<"shake" | "nuts" | "banana", Per> = {
  shake: { whey: 30 },
  nuts: { nuts: 30 },
  banana: { banana: 120 },
};

/** Cooking days and the days each one feeds: Sunday 0, Wednesday 3. */
export const cookingDays: { weekday: number; days: number }[] = [
  { weekday: 0, days: 3 },
  { weekday: 3, days: 4 },
];

/** Days a salad keeps once made, the cooking day included: it goes in the first boxes. */
export const saladDays = 2;

/** Glass boxes in the kitchen. */
export const boxesOwned = 20;
