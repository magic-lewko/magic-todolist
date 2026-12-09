import { forms as f, type PluralForms } from "../format.ts";

/**
 * The foods of Jedzonko with their macros per 100 g from typical Polish labels (cans: drained
 * weight), good to about 5-10%. Carbs are without fibre, as on Polish labels.
 */

export type FoodId =
  | "chicken"
  | "turkey"
  | "mince"
  | "eggs"
  | "tuna"
  | "skyr"
  | "cottage"
  | "ham"
  | "feta"
  | "yogurt"
  | "cream"
  | "bread"
  | "banana"
  | "tomatoes"
  | "leaves"
  | "vegMix"
  | "broccoli"
  | "beans"
  | "mexMix"
  | "mushrooms"
  | "potatoes"
  | "rice"
  | "buckwheat"
  | "pasta"
  | "couscous"
  | "oats"
  | "kidneyBeans"
  | "chickpeas"
  | "corn"
  | "cannedTomatoes"
  | "passata"
  | "coconut"
  | "soy"
  | "honey"
  | "oil"
  | "peanut"
  | "nuts"
  | "whey"
  | "gyros"
  | "curry"
  | "chili"
  | "herbs"
  | "paprika"
  | "pork"
  | "cheese"
  | "milk"
  | "spinach"
  | "peas"
  | "peppers"
  | "chineseMix"
  | "cucumber"
  | "sweetPotatoes"
  | "bulgur"
  | "tortilla"
  | "berries"
  | "pesto"
  | "kefir"
  | "babySpinach"
  | "kiwi"
  | "apple"
  | "ginger"
  | "beet"
  | "cocoa"
  | "turmeric"
  | "cinnamon"
  | "chia"
  | "lemon"
  | "strawberries";

/** Fresh things are bought on the day of cooking, the rest once for the whole plan. */
export type ListId = "fresh" | "pantry";

export interface Unit {
  /** Grams in one. */
  size: number;
  forms: PluralForms;
}

export interface Food {
  /** On the shopping list, with the pack. */
  name: string;
  /** In a recipe: "kurczak 1,7 kg". */
  short: string;
  list: ListId;
  /** kcal, protein, fat, carbs in 100 g. */
  per100: [number, number, number, number];
  /** How it is bought: whole packs, or by weight in kg or in grams. */
  buy: Unit | "kg" | "g";
  /** How a recipe counts it, when not in packs: spoons, bags, pieces. */
  use?: Unit;
  /** In the list of foods, when the short name says too little. */
  label?: string;
  /** Salt, pepper, water: in a recipe, never on a shopping list. */
  staple?: boolean;
}

export const units = {
  pack: f("paczka", "paczki", "paczek"),
  can: f("puszka", "puszki", "puszek"),
  cup: f("kubek", "kubki", "kubków"),
  box: f("opakowanie", "opakowania", "opakowań"),
  jar: f("słoik", "słoiki", "słoików"),
  bottle: f("butelka", "butelki", "butelek"),
  sachet: f("torebka", "torebki", "torebek"),
  spoon: f("łyżka", "łyżki", "łyżek"),
  teaspoon: f("łyżeczka", "łyżeczki", "łyżeczek"),
  bag: f("woreczek", "woreczki", "woreczków"),
  piece: f("szt.", "szt.", "szt."),
  loaf: f("bochenek", "bochenki", "bochenków"),
  cube: f("kostka", "kostki", "kostek"),
  bunch: f("pęczek", "pęczki", "pęczków"),
  head: f("główka", "główki", "główek"),
  pot: f("doniczka", "doniczki", "doniczek"),
  bar: f("tabliczka", "tabliczki", "tabliczek"),
  handful: f("garść", "garście", "garści"),
  glass: f("szklanka", "szklanki", "szklanek"),
  lump: f("kawałek", "kawałki", "kawałków"),
};

const { pack, can, cup, box, jar, bottle, sachet, spoon, teaspoon, bag, piece, loaf } = units;
const { handful, glass, lump } = units;

function spice(name: string): Food {
  return {
    name: `Przyprawa ${name}`,
    short: name,
    label: `przyprawa ${name}`,
    list: "pantry",
    per100: [0, 0, 0, 0],
    buy: { size: 30, forms: sachet },
    use: { size: 8, forms: spoon },
  };
}

export const foods: Record<FoodId, Food> = {
  chicken: {
    name: "Filet lub polędwiczki z\u00a0kurczaka",
    short: "kurczak",
    list: "fresh",
    per100: [105, 23, 1.5, 0],
    buy: "kg",
  },
  turkey: {
    name: "Indyk na gulasz (pokrojony)",
    short: "indyk",
    list: "fresh",
    per100: [100, 22, 1.5, 0],
    buy: "kg",
  },
  mince: {
    name: "Mięso mielone z\u00a0indyka, 400\u00a0g",
    short: "mielone",
    list: "fresh",
    per100: [150, 19, 8, 0],
    buy: { size: 400, forms: pack },
  },
  eggs: {
    name: "Jajka, 10\u00a0szt.",
    short: "jajka",
    list: "fresh",
    per100: [143, 12.6, 9.9, 0.7],
    buy: { size: 550, forms: box },
    use: { size: 55, forms: f("jajko", "jajka", "jajek") },
  },
  tuna: {
    name: "Tuńczyk w\u00a0sosie własnym, 170\u00a0g",
    short: "tuńczyk",
    list: "pantry",
    per100: [105, 24, 1, 0],
    buy: { size: 120, forms: can },
  },
  skyr: {
    name: "Skyr naturalny, 150\u00a0g",
    short: "skyr",
    list: "fresh",
    per100: [64, 12, 0.2, 4],
    buy: { size: 150, forms: cup },
  },
  cottage: {
    name: "Serek wiejski, 200\u00a0g",
    short: "serek wiejski",
    list: "fresh",
    per100: [97, 11, 4.5, 2],
    buy: { size: 200, forms: cup },
  },
  ham: {
    name: "Szynka z\u00a0indyka w\u00a0plastrach, 100\u00a0g",
    short: "szynka",
    list: "fresh",
    per100: [100, 19, 2, 1.5],
    buy: { size: 100, forms: pack },
  },
  feta: {
    name: "Ser feta, 150\u00a0g",
    short: "feta",
    list: "fresh",
    per100: [260, 14, 21, 1],
    buy: { size: 150, forms: box },
  },
  yogurt: {
    name: "Jogurt naturalny, 400\u00a0g",
    short: "jogurt naturalny",
    list: "fresh",
    per100: [60, 4.5, 3, 4],
    buy: { size: 400, forms: cup },
    use: { size: 25, forms: spoon },
  },
  cream: {
    name: "Śmietanka 12%, 200\u00a0ml",
    short: "śmietanka",
    list: "fresh",
    per100: [133, 2.8, 12, 4],
    buy: { size: 200, forms: f("kartonik", "kartoniki", "kartoników") },
  },
  bread: {
    name: "Chleb żytni razowy, krojony",
    short: "chleb",
    list: "fresh",
    per100: [230, 6, 1.5, 45],
    buy: { size: 500, forms: loaf },
    use: { size: 35, forms: f("kromka", "kromki", "kromek") },
  },
  banana: {
    name: "Banany",
    short: "banany",
    list: "fresh",
    per100: [89, 1.1, 0.3, 20],
    buy: { size: 120, forms: piece },
  },
  tomatoes: {
    name: "Pomidorki koktajlowe, 250\u00a0g",
    short: "pomidorki",
    list: "fresh",
    per100: [18, 0.9, 0.2, 3.5],
    buy: { size: 250, forms: box },
  },
  leaves: {
    name: "Mix sałat, 150\u00a0g",
    short: "mix sałat",
    list: "fresh",
    per100: [15, 1.4, 0.2, 2],
    buy: { size: 150, forms: pack },
  },
  vegMix: {
    name: "Warzywa mrożone bez sosu, 450\u00a0g",
    short: "warzywa mrożone",
    list: "fresh",
    per100: [40, 2, 0.5, 6],
    buy: { size: 450, forms: pack },
  },
  broccoli: {
    name: "Brokuły mrożone, 450\u00a0g",
    short: "brokuły",
    list: "fresh",
    per100: [30, 3, 0.4, 4],
    buy: { size: 450, forms: pack },
  },
  beans: {
    name: "Fasolka szparagowa mrożona, 450\u00a0g",
    short: "fasolka",
    list: "fresh",
    per100: [30, 2, 0.2, 5],
    buy: { size: 450, forms: pack },
  },
  mexMix: {
    name: "Mieszanka meksykańska mrożona, 450\u00a0g",
    short: "mieszanka meksykańska",
    list: "fresh",
    per100: [70, 3.5, 1, 11],
    buy: { size: 450, forms: pack },
  },
  mushrooms: {
    name: "Pieczarki mrożone krojone, 450\u00a0g",
    short: "pieczarki",
    list: "fresh",
    per100: [22, 3, 0.3, 2],
    buy: { size: 450, forms: pack },
  },
  potatoes: {
    name: "Ziemniaki mini, 1\u00a0kg",
    short: "ziemniaki mini",
    list: "fresh",
    per100: [77, 2, 0.1, 17],
    buy: { size: 1000, forms: f("siatka", "siatki", "siatek") },
  },
  rice: {
    name: "Ryż w\u00a0woreczkach, 4\u00a0×\u00a0100\u00a0g",
    short: "ryż",
    list: "pantry",
    per100: [350, 7, 0.6, 78],
    buy: { size: 400, forms: pack },
    use: { size: 100, forms: bag },
  },
  buckwheat: {
    name: "Kasza gryczana w\u00a0woreczkach, 4\u00a0×\u00a0100\u00a0g",
    short: "kasza gryczana",
    list: "pantry",
    per100: [345, 12.6, 3.1, 62],
    buy: { size: 400, forms: pack },
    use: { size: 100, forms: bag },
  },
  pasta: {
    name: "Makaron pełnoziarnisty, 500\u00a0g",
    short: "makaron",
    list: "pantry",
    per100: [340, 13, 2.5, 62],
    buy: { size: 500, forms: pack },
  },
  couscous: {
    name: "Kasza kuskus, 300\u00a0g",
    short: "kuskus",
    list: "pantry",
    per100: [355, 12, 1.5, 72],
    buy: { size: 300, forms: pack },
  },
  oats: {
    name: "Płatki owsiane, 500\u00a0g",
    short: "płatki owsiane",
    list: "pantry",
    per100: [370, 13, 7, 60],
    buy: { size: 500, forms: pack },
  },
  kidneyBeans: {
    name: "Fasola czerwona, puszka 400\u00a0g",
    short: "fasola czerwona",
    list: "pantry",
    per100: [100, 7, 0.5, 14],
    buy: { size: 240, forms: can },
  },
  chickpeas: {
    name: "Ciecierzyca, puszka 400\u00a0g",
    short: "ciecierzyca",
    list: "pantry",
    per100: [130, 7, 2.5, 17],
    buy: { size: 240, forms: can },
  },
  corn: {
    name: "Kukurydza, puszka 340\u00a0g",
    short: "kukurydza",
    list: "pantry",
    per100: [80, 2.9, 1.2, 14],
    buy: { size: 285, forms: can },
  },
  cannedTomatoes: {
    name: "Pomidory krojone, puszka 400\u00a0g",
    short: "pomidory z\u00a0puszki",
    list: "pantry",
    per100: [22, 1, 0.1, 4],
    buy: { size: 400, forms: can },
  },
  passata: {
    name: "Passata pomidorowa, 500\u00a0g",
    short: "passata",
    list: "pantry",
    per100: [30, 1.4, 0.2, 5],
    buy: { size: 500, forms: bottle },
  },
  coconut: {
    name: "Mleczko kokosowe light, puszka 400\u00a0ml",
    short: "mleczko kokosowe",
    list: "pantry",
    per100: [90, 1, 8.5, 2],
    buy: { size: 400, forms: can },
  },
  soy: {
    name: "Sos sojowy, 150\u00a0ml",
    short: "sos sojowy",
    list: "pantry",
    per100: [53, 8, 0, 5],
    buy: { size: 150, forms: bottle },
    use: { size: 15, forms: spoon },
  },
  honey: {
    name: "Miód, 400\u00a0g",
    short: "miód",
    list: "pantry",
    per100: [320, 0.3, 0, 80],
    buy: { size: 400, forms: jar },
    use: { size: 20, forms: spoon },
  },
  oil: {
    name: "Oliwa lub olej rzepakowy, 1\u00a0l",
    short: "oliwa",
    list: "pantry",
    per100: [884, 0, 100, 0],
    buy: { size: 900, forms: bottle },
    use: { size: 10, forms: spoon },
  },
  peanut: {
    name: "Masło orzechowe 100%, 350\u00a0g",
    short: "masło orzechowe",
    list: "pantry",
    per100: [610, 26, 50, 12],
    buy: { size: 350, forms: jar },
    use: { size: 15, forms: spoon },
  },
  nuts: {
    name: "Mix orzechów, 200\u00a0g",
    short: "mix orzechów",
    list: "pantry",
    per100: [610, 18, 54, 12],
    buy: { size: 200, forms: pack },
    use: { size: 30, forms: handful },
  },
  whey: {
    name: "Odżywka białkowa, 900\u00a0g",
    short: "odżywka",
    list: "pantry",
    per100: [400, 75, 6, 8],
    buy: { size: 900, forms: pack },
    use: { size: 30, forms: f("miarka", "miarki", "miarek") },
  },
  gyros: spice("gyros"),
  curry: spice("curry"),
  chili: spice("meksykańska"),
  herbs: spice("oregano"),
  paprika: spice("papryka z\u00a0czosnkiem"),
  pork: {
    name: "Polędwiczka wieprzowa",
    short: "polędwiczka",
    list: "fresh",
    per100: [110, 21, 2.5, 0],
    buy: "kg",
  },
  cheese: {
    name: "Mozzarella light tarta, 150\u00a0g",
    short: "mozzarella tarta",
    list: "fresh",
    per100: [210, 24, 12, 1],
    buy: { size: 150, forms: pack },
    use: { size: 30, forms: handful },
  },
  milk: {
    name: "Mleko 2%, 1\u00a0l",
    short: "mleko",
    list: "fresh",
    per100: [50, 3.4, 2, 4.8],
    buy: { size: 1000, forms: f("karton", "kartony", "kartonów") },
    use: { size: 250, forms: glass },
  },
  spinach: {
    name: "Szpinak mrożony rozdrobniony, 450\u00a0g",
    short: "szpinak",
    list: "fresh",
    per100: [25, 3, 0.4, 1.5],
    buy: { size: 450, forms: pack },
  },
  peas: {
    name: "Groszek z\u00a0marchewką mrożony, 450\u00a0g",
    short: "groszek z\u00a0marchewką",
    list: "fresh",
    per100: [55, 3.5, 0.4, 8],
    buy: { size: 450, forms: pack },
  },
  peppers: {
    name: "Papryka mrożona w\u00a0paskach, 450\u00a0g",
    short: "papryka",
    list: "fresh",
    per100: [30, 1, 0.3, 5],
    buy: { size: 450, forms: pack },
  },
  chineseMix: {
    name: "Mieszanka chińska mrożona, 450\u00a0g",
    short: "mieszanka chińska",
    list: "fresh",
    per100: [35, 2, 0.3, 5],
    buy: { size: 450, forms: pack },
  },
  cucumber: {
    name: "Ogórki zielone",
    short: "ogórek",
    list: "fresh",
    per100: [13, 0.7, 0.1, 2.5],
    buy: { size: 300, forms: piece },
  },
  sweetPotatoes: {
    name: "Bataty",
    short: "bataty",
    list: "fresh",
    per100: [86, 1.6, 0.1, 20],
    buy: "kg",
  },
  bulgur: {
    name: "Kasza bulgur w\u00a0woreczkach, 4\u00a0×\u00a0100\u00a0g",
    short: "kasza bulgur",
    list: "pantry",
    per100: [350, 12, 1.5, 70],
    buy: { size: 400, forms: pack },
    use: { size: 100, forms: bag },
  },
  tortilla: {
    name: "Tortille pełnoziarniste, 6\u00a0szt.",
    short: "tortille",
    list: "pantry",
    per100: [300, 9, 7, 48],
    buy: { size: 360, forms: pack },
    use: { size: 60, forms: f("tortilla", "tortille", "tortilli") },
  },
  berries: {
    name: "Owoce leśne mrożone, 450\u00a0g",
    short: "owoce leśne",
    list: "fresh",
    per100: [45, 0.9, 0.3, 9],
    buy: { size: 450, forms: pack },
    use: { size: 50, forms: handful },
  },
  pesto: {
    name: "Pesto bazyliowe, 190\u00a0g",
    short: "pesto",
    list: "pantry",
    per100: [450, 5, 45, 6],
    buy: { size: 190, forms: jar },
    use: { size: 15, forms: spoon },
  },
  kefir: {
    name: "Kefir 2%, 400\u00a0g",
    short: "kefir",
    list: "fresh",
    per100: [50, 3.4, 2, 4.7],
    buy: { size: 400, forms: bottle },
    use: { size: 250, forms: glass },
  },
  babySpinach: {
    name: "Szpinak baby, 150\u00a0g",
    short: "szpinak baby",
    list: "fresh",
    per100: [23, 2.9, 0.4, 1.4],
    buy: { size: 150, forms: pack },
    use: { size: 25, forms: handful },
  },
  kiwi: {
    name: "Kiwi",
    short: "kiwi",
    list: "fresh",
    per100: [61, 1.1, 0.5, 12],
    buy: { size: 75, forms: piece },
  },
  apple: {
    name: "Jabłka",
    short: "jabłko",
    list: "fresh",
    per100: [52, 0.3, 0.2, 11.5],
    buy: { size: 180, forms: piece },
  },
  ginger: {
    name: "Imbir świeży",
    short: "imbir",
    list: "fresh",
    per100: [80, 1.8, 0.8, 16],
    buy: { size: 50, forms: lump },
  },
  beet: {
    name: "Buraki gotowane, 500\u00a0g",
    short: "burak gotowany",
    list: "fresh",
    per100: [44, 1.7, 0.2, 8],
    buy: { size: 500, forms: pack },
  },
  cocoa: {
    name: "Kakao naturalne, 150\u00a0g",
    short: "kakao",
    list: "pantry",
    per100: [345, 22, 11, 12],
    buy: { size: 150, forms: box },
    use: { size: 5, forms: teaspoon },
  },
  turmeric: {
    name: "Kurkuma mielona, 20\u00a0g",
    short: "kurkuma",
    list: "pantry",
    per100: [312, 9.7, 3.3, 44],
    buy: { size: 20, forms: sachet },
    use: { size: 3, forms: teaspoon },
  },
  cinnamon: {
    name: "Cynamon mielony, 15\u00a0g",
    short: "cynamon",
    list: "pantry",
    per100: [247, 4, 1.2, 27],
    buy: { size: 15, forms: sachet },
    use: { size: 3, forms: teaspoon },
  },
  chia: {
    name: "Nasiona chia, 125\u00a0g",
    short: "nasiona chia",
    list: "pantry",
    per100: [486, 17, 31, 8],
    buy: { size: 125, forms: sachet },
    use: { size: 12, forms: spoon },
  },
  lemon: {
    name: "Cytryny (na sok)",
    short: "sok z\u00a0cytryny",
    list: "fresh",
    per100: [22, 0.4, 0.2, 6.9],
    buy: { size: 30, forms: piece },
  },
  strawberries: {
    name: "Truskawki mrożone, 450\u00a0g",
    short: "truskawki",
    list: "fresh",
    per100: [32, 0.7, 0.3, 5.7],
    buy: { size: 450, forms: pack },
    use: { size: 50, forms: handful },
  },
};

/** The list of foods you can untick, in groups, in this order. Shopping lists keep it too. */
export const foodGroups: { name: string; foods: FoodId[] }[] = [
  {
    name: "Mięso i\u00a0ryby",
    foods: ["chicken", "turkey", "mince", "pork", "ham", "tuna"],
  },
  {
    name: "Nabiał i\u00a0jajka",
    foods: ["eggs", "skyr", "cottage", "yogurt", "kefir", "feta", "cheese", "milk", "cream"],
  },
  {
    name: "Pieczywo, kasze, ziemniaki",
    foods: [
      "bread",
      "tortilla",
      "rice",
      "buckwheat",
      "bulgur",
      "pasta",
      "couscous",
      "oats",
      "potatoes",
      "sweetPotatoes",
    ],
  },
  {
    name: "Warzywa i\u00a0strączki",
    foods: [
      "tomatoes",
      "cucumber",
      "leaves",
      "vegMix",
      "broccoli",
      "beans",
      "spinach",
      "babySpinach",
      "beet",
      "peas",
      "peppers",
      "mexMix",
      "chineseMix",
      "mushrooms",
      "corn",
      "kidneyBeans",
      "chickpeas",
      "cannedTomatoes",
      "passata",
    ],
  },
  {
    name: "Owoce",
    foods: ["banana", "berries", "strawberries", "kiwi", "apple", "lemon"],
  },
  {
    name: "Przekąski i\u00a0dodatki",
    foods: ["nuts", "peanut", "chia", "whey", "cocoa", "honey", "coconut", "pesto", "soy", "oil"],
  },
  {
    name: "Przyprawy",
    foods: ["gyros", "curry", "chili", "herbs", "paprika", "ginger", "turmeric", "cinnamon"],
  },
];

/**
 * An unticked food gives way to the first one here you still eat, as many kcal of it; two light
 * foods (under 100 kcal in 100 g) swap gram for gram. With none, the recipe goes without it, and a
 * dish that loses a quarter of its kcal or 30% of its protein that way leaves the menu.
 */
export const insteadOf: Partial<Record<FoodId, FoodId[]>> = {
  chicken: ["turkey", "pork"],
  turkey: ["chicken", "pork"],
  pork: ["chicken", "turkey"],
  mince: ["turkey", "chicken"],
  tuna: ["chicken", "eggs"],
  eggs: ["tuna"],
  skyr: ["cottage", "yogurt"],
  cottage: ["skyr"],
  yogurt: ["skyr"],
  kefir: ["yogurt", "milk"],
  cream: ["yogurt"],
  cheese: ["feta"],
  milk: ["yogurt"],
  vegMix: ["broccoli", "beans"],
  broccoli: ["vegMix", "beans"],
  beans: ["broccoli", "vegMix"],
  mexMix: ["peppers", "vegMix"],
  peppers: ["mexMix", "vegMix"],
  chineseMix: ["vegMix", "broccoli"],
  spinach: ["broccoli", "vegMix"],
  babySpinach: ["spinach"],
  peas: ["vegMix", "corn"],
  mushrooms: ["vegMix"],
  cucumber: ["tomatoes"],
  potatoes: ["rice", "buckwheat"],
  sweetPotatoes: ["potatoes", "rice"],
  rice: ["buckwheat", "couscous"],
  buckwheat: ["bulgur", "rice"],
  bulgur: ["buckwheat", "couscous"],
  pasta: ["rice"],
  couscous: ["bulgur", "rice"],
  tortilla: ["bread"],
  berries: ["banana"],
  strawberries: ["berries", "banana"],
  kiwi: ["apple"],
  apple: ["banana"],
  pesto: ["oil"],
  kidneyBeans: ["chickpeas"],
  chickpeas: ["kidneyBeans"],
  cannedTomatoes: ["passata"],
  passata: ["cannedTomatoes"],
  coconut: ["cream"],
  peanut: ["nuts"],
};

export interface Nutrient {
  id: string;
  name: string;
  /** "Może brakować wapnia." */
  of: string;
  /** Foods on this menu that give a good part of a day's need. */
  sources: FoodId[];
}

/** Only what a menu of these foods can run short of. A hint, not a diet. */
export const nutrients: Nutrient[] = [
  {
    id: "calcium",
    name: "wapń",
    of: "wapnia",
    sources: ["skyr", "cottage", "yogurt", "feta", "cheese", "milk"],
  },
  {
    id: "iron",
    name: "żelazo",
    of: "żelaza",
    sources: ["oats", "buckwheat", "kidneyBeans", "chickpeas", "eggs", "bread", "spinach", "pork"],
  },
  {
    id: "magnesium",
    name: "magnez",
    of: "magnezu",
    sources: [
      "buckwheat",
      "bulgur",
      "oats",
      "nuts",
      "peanut",
      "pasta",
      "bread",
      "chickpeas",
      "kidneyBeans",
      "spinach",
    ],
  },
  {
    id: "potassium",
    name: "potas",
    of: "potasu",
    sources: [
      "potatoes",
      "sweetPotatoes",
      "banana",
      "spinach",
      "tomatoes",
      "cannedTomatoes",
      "passata",
      "kidneyBeans",
      "chickpeas",
      "mushrooms",
      "broccoli",
    ],
  },
  {
    id: "zinc",
    name: "cynk",
    of: "cynku",
    sources: [
      "turkey",
      "mince",
      "pork",
      "eggs",
      "cheese",
      "oats",
      "buckwheat",
      "nuts",
      "peanut",
      "chickpeas",
    ],
  },
  {
    id: "b12",
    name: "witamina B12",
    of: "witaminy B12",
    sources: [
      "tuna",
      "eggs",
      "mince",
      "turkey",
      "chicken",
      "ham",
      "pork",
      "skyr",
      "cottage",
      "yogurt",
      "feta",
      "cheese",
      "milk",
    ],
  },
  {
    id: "vitaminC",
    name: "witamina C",
    of: "witaminy C",
    sources: [
      "broccoli",
      "peppers",
      "mexMix",
      "chineseMix",
      "berries",
      "potatoes",
      "tomatoes",
      "vegMix",
      "beans",
    ],
  },
  {
    id: "fibre",
    name: "błonnik",
    of: "błonnika",
    sources: [
      "oats",
      "bread",
      "tortilla",
      "buckwheat",
      "bulgur",
      "pasta",
      "kidneyBeans",
      "chickpeas",
      "peas",
      "sweetPotatoes",
      "berries",
      "broccoli",
      "vegMix",
      "mexMix",
      "beans",
    ],
  },
];

/** Grams of each food in one box, breakfast, snack or glass. */
export type Per = Partial<Record<FoodId, number>>;

export function isFood(id: string): id is FoodId {
  return Object.hasOwn(foods, id);
}
