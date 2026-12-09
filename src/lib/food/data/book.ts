import { forms as f, type PluralForms } from "../format.ts";
import { units, type FoodId, type ListId, type Unit } from "./foods.ts";
import type { Make } from "./dishes.ts";

/**
 * Recipes from a private recipe book are not in this code as text: the repo is public, so they
 * ship sealed in recipes.bin, and a private link with the key opens them on a phone.
 */

export type BookKind = "warm" | "salad" | "breakfast";

export interface BookItem {
  name: string;
  /** Grams in the book's portion. */
  grams: number;
  /** The book's kitchen measure: 1.2 x "Łyżka". */
  measure?: { n: number; unit: string };
  /** The same food in the app, so the lists add the two up. */
  food?: FoodId;
  list?: ListId;
  /** Salt, pepper, water: in the recipe, not on the list. */
  staple?: boolean;
}

export interface BookRecipe {
  id: string;
  kind: BookKind;
  name: string;
  page?: number;
  /** kcal, protein, fat and carbs of the book's portion. */
  portion: { kcal: number; protein: number; fat: number; carbs: number };
  items: BookItem[];
  steps: string[];
  notes?: string[];
  /** Breakfasts: when it is made; overnight oats in the evening, else in the morning. */
  make?: Make;
}

/** kcal of one box or breakfast from the book, whatever its portion: about as much as the app's. */
export const bookBox: Record<BookKind, number> = {
  warm: 650,
  salad: 600,
  breakfast: 480,
};

const { box, sachet, jar, bottle, pack, can, cup, cube, bunch, head, pot, bar, loaf, piece } =
  units;

/** The book's measures, for counting them in a recipe. */
export const measures: Record<string, PluralForms> = {
  Łyżka: units.spoon,
  Łyżeczka: units.teaspoon,
  Sztuka: piece,
  Szczypta: f("szczypta", "szczypty", "szczypt"),
  Opakowanie: box,
  Szklanka: units.glass,
  Garść: units.handful,
  Ząbek: f("ząbek", "ząbki", "ząbków"),
  Kromka: f("kromka", "kromki", "kromek"),
  Kostka: cube,
  Plaster: f("plaster", "plastry", "plastrów"),
  Plasterek: f("plasterek", "plasterki", "plasterków"),
  Listek: f("listek", "listki", "listków"),
  Liść: f("liść", "liście", "liści"),
};

/** Measures a shop sells by; the rest is bought by weight. */
export const soldBy = ["Sztuka", "Opakowanie", "Kostka", "Ząbek"];

export interface Stock {
  /** How a shop sells it, when not the way the book counts it. */
  buy?: Unit | "kg";
  /** On the shopping list, with the pack. */
  name?: string;
}

/** Foods only the book has, by the slug of their name: the packs a shop sells them in. */
export const bookStock: Record<string, Stock> = {
  ajvar: {
    buy: { size: 350, forms: jar },
    name: "Ajvar, 350\u00a0g",
  },
  "bazylia-suszona": {
    buy: { size: 8, forms: sachet },
    name: "Bazylia suszona, 8\u00a0g",
  },
  "bazylia-swieza": {
    buy: { size: 20, forms: pot },
    name: "Bazylia w\u00a0doniczce",
  },
  "borowki-amerykanskie": {
    buy: { size: 300, forms: box },
    name: "Borówki amerykańskie, 300\u00a0g",
  },
  burrata: {
    buy: { size: 125, forms: box },
    name: "Burrata, 125\u00a0g",
  },
  "chili-mielone": {
    buy: { size: 15, forms: sachet },
    name: "Chili mielone, 15\u00a0g",
  },
  "chleb-graham": {
    buy: { size: 450, forms: loaf },
    name: "Chleb graham krojony, 450\u00a0g",
  },
  cynamon: {
    buy: { size: 15, forms: sachet },
    name: "Cynamon, 15\u00a0g",
  },
  czosnek: {
    buy: { size: 50, forms: head },
    name: "Czosnek",
  },
  "czosnek-granulowany": {
    buy: { size: 20, forms: sachet },
    name: "Czosnek granulowany, 20\u00a0g",
  },
  "czekolada-gorzka": {
    buy: { size: 100, forms: bar },
    name: "Czekolada gorzka 70%, 100\u00a0g",
  },
  dorsz: {
    buy: { size: 330, forms: box },
    name: "Polędwica z\u00a0dorsza, 330\u00a0g",
  },
  "dzem-100-owocow": {
    buy: { size: 220, forms: jar },
    name: "Dżem 100% z\u00a0owoców, 220\u00a0g",
  },
  "ekstrakt-waniliowy": {
    buy: { size: 9, forms: bottle },
    name: "Aromat waniliowy, 9\u00a0ml",
  },
  erytrytol: {
    buy: { size: 250, forms: box },
    name: "Erytrytol, 250\u00a0g",
  },
  "fasola-biala-z-puszki": {
    buy: { size: 240, forms: can },
    name: "Fasola biała, puszka 400\u00a0g",
  },
  "galka-muszkatolowa": {
    buy: { size: 9, forms: sachet },
    name: "Gałka muszkatołowa, 9\u00a0g",
  },
  gnocchi: {
    buy: { size: 500, forms: pack },
    name: "Gnocchi, 500\u00a0g",
  },
  herbatniki: {
    buy: { size: 250, forms: pack },
    name: "Herbatniki, 250\u00a0g",
  },
  hummus: {
    buy: { size: 160, forms: cup },
    name: "Hummus, 160\u00a0g",
  },
  "imbir-mielony": {
    buy: { size: 15, forms: sachet },
    name: "Imbir mielony, 15\u00a0g",
  },
  jarmuz: {
    buy: { size: 200, forms: pack },
    name: "Jarmuż, 200\u00a0g",
  },
  "jogurt-grecki-light": {
    buy: { size: 400, forms: cup },
    name: "Jogurt typu greckiego, 400\u00a0g",
  },
  kakao: {
    buy: { size: 150, forms: box },
    name: "Kakao, 150\u00a0g",
  },
  "kasza-peczak": {
    buy: { size: 400, forms: pack },
    name: "Kasza pęczak, 4\u00a0×\u00a0100\u00a0g",
  },
  keczup: {
    buy: { size: 480, forms: bottle },
    name: "Keczup, 480\u00a0g",
  },
  "kmin-rzymski": {
    buy: { size: 15, forms: sachet },
    name: "Kmin rzymski, 15\u00a0g",
  },
  koperek: {
    buy: { size: 50, forms: bunch },
    name: "Koperek",
  },
  "kopytka-gotowe": {
    buy: { size: 500, forms: pack },
    name: "Kopytka, 500\u00a0g",
  },
  "kostka-rosolowa": {
    buy: { size: 120, forms: pack },
    name: "Kostki rosołowe, 12\u00a0szt.",
  },
  kurkuma: {
    buy: { size: 20, forms: sachet },
    name: "Kurkuma, 20\u00a0g",
  },
  lawasz: {
    buy: { size: 325, forms: pack },
    name: "Lawasz, 325\u00a0g",
  },
  losos: {
    buy: { size: 300, forms: box },
    name: "Filet z\u00a0łososia, 300\u00a0g",
  },
  "makaron-z-soczewicy-czerwonej": {
    buy: { size: 250, forms: pack },
    name: "Makaron z\u00a0czerwonej soczewicy, 250\u00a0g",
  },
  migdaly: {
    buy: { size: 180, forms: sachet },
    name: "Migdały, 180\u00a0g",
  },
  musztarda: {
    buy: { size: 185, forms: jar },
    name: "Musztarda, 185\u00a0g",
  },
  "nasiona-chia": {
    buy: { size: 125, forms: sachet },
    name: "Nasiona chia, 125\u00a0g",
  },
  "natka-pietruszki": {
    buy: { size: 40, forms: bunch },
    name: "Natka pietruszki",
  },
  "ogorki-konserwowe": {
    buy: { size: 450, forms: jar },
    name: "Ogórki konserwowe, słoik 920\u00a0g",
  },
  "oliwki-czarne": {
    buy: { size: 150, forms: jar },
    name: "Oliwki czarne, słoik 340\u00a0g",
  },
  "orzechy-arachidowe": {
    buy: { size: 400, forms: sachet },
    name: "Orzeszki ziemne niesolone, 400\u00a0g",
  },
  "orzechy-laskowe": {
    buy: { size: 180, forms: sachet },
    name: "Orzechy laskowe, 180\u00a0g",
  },
  "orzechy-nerkowca": {
    buy: { size: 155, forms: sachet },
    name: "Orzechy nerkowca, 155\u00a0g",
  },
  "orzechy-wloskie": {
    buy: { size: 180, forms: sachet },
    name: "Orzechy włoskie, 180\u00a0g",
  },
  "papryczka-chili": {
    buy: { size: 15, forms: piece },
    name: "Papryczka chili",
  },
  "papryka-slodka": {
    buy: { size: 20, forms: sachet },
    name: "Papryka słodka, 20\u00a0g",
  },
  "papryka-wedzona": {
    buy: { size: 20, forms: sachet },
    name: "Papryka wędzona, 20\u00a0g",
  },
  parmezan: {
    buy: { size: 100, forms: pack },
    name: "Parmezan lub Grana Padano, tarty, 100\u00a0g",
  },
  "pestki-dyni": {
    buy: { size: 180, forms: sachet },
    name: "Pestki dyni, 180\u00a0g",
  },
  "pieczywo-chrupkie": {
    buy: { size: 200, forms: pack },
    name: "Pieczywo chrupkie, 200\u00a0g",
  },
  "platki-migdalowe": {
    buy: { size: 150, forms: sachet },
    name: "Płatki migdałowe, 150\u00a0g",
  },
  "przyprawa-z-suszonymi-pomidorami-czosnkiem-i-bazylia": {
    buy: { size: 15, forms: sachet },
    name: "Przyprawa suszone pomidory z\u00a0czosnkiem i\u00a0bazylią, 15\u00a0g",
  },
  roszponka: {
    buy: { size: 100, forms: pack },
    name: "Roszponka, 100\u00a0g",
  },
  rukola: {
    buy: { size: 100, forms: pack },
    name: "Rukola, 100\u00a0g",
  },
  "ryz-do-risotto": {
    buy: { size: 1000, forms: pack },
    name: "Ryż do risotto (arborio), 1\u00a0kg",
  },
  salata: {
    buy: { size: 150, forms: head },
    name: "Sałata masłowa",
  },
  "salata-lodowa": {
    buy: { size: 500, forms: head },
    name: "Sałata lodowa",
  },
  "ser-camembert": {
    buy: { size: 120, forms: box },
    name: "Ser camembert, 120\u00a0g",
  },
  "ser-cheddar": {
    buy: { size: 300, forms: pack },
    name: "Ser cheddar w\u00a0plastrach, 300\u00a0g",
  },
  "ser-twarogowy-chudy": {
    buy: { size: 250, forms: cube },
    name: "Twaróg chudy, 250\u00a0g",
  },
  "serek-smietankowy": {
    buy: { size: 200, forms: cup },
    name: "Serek śmietankowy, 200\u00a0g",
  },
  sezam: {
    buy: { size: 100, forms: sachet },
    name: "Sezam, 100\u00a0g",
  },
  "siemie-lniane-mielone": {
    buy: { size: 250, forms: sachet },
    name: "Siemię lniane mielone, 250\u00a0g",
  },
  "skyr-pitny": {
    buy: { size: 330, forms: bottle },
    name: "Skyr pitny, 330\u00a0ml",
  },
  "skyr-waniliowy": {
    buy: { size: 150, forms: cup },
    name: "Skyr waniliowy, 150\u00a0g",
  },
  "sok-cytrynowy": {
    buy: { size: 30, forms: piece },
    name: "Cytryny (na sok)",
  },
  "sos-sriracha": {
    buy: { size: 200, forms: bottle },
    name: "Sos sriracha, 200\u00a0ml",
  },
  "suszone-pomidory-w-oleju": {
    buy: { size: 170, forms: jar },
    name: "Suszone pomidory w\u00a0oleju, 280\u00a0g",
  },
  "syrop-klonowy": {
    buy: { size: 250, forms: bottle },
    name: "Syrop klonowy, 189\u00a0ml",
  },
  szczypiorek: {
    buy: { size: 30, forms: bunch },
    name: "Szczypiorek",
  },
  "szpinak-swiezy": {
    buy: { size: 150, forms: pack },
    name: "Szpinak baby, 150\u00a0g",
  },
  tahini: {
    buy: { size: 300, forms: jar },
    name: "Tahini, 300\u00a0g",
  },
  "tofu-naturalne": {
    buy: { size: 180, forms: box },
    name: "Tofu naturalne, 180\u00a0g",
  },
  "tofu-wedzone": {
    buy: { size: 180, forms: box },
    name: "Tofu wędzone, 180\u00a0g",
  },
  "tortellini-ze-szpinakiem-i-ricotta": {
    buy: { size: 250, forms: pack },
    name: "Tortellini ze szpinakiem i\u00a0ricottą, 250\u00a0g",
  },
  truskawki: {
    buy: { size: 450, forms: sachet },
    name: "Truskawki mrożone, 450\u00a0g",
  },
  tymianek: {
    buy: { size: 8, forms: sachet },
    name: "Tymianek, 8\u00a0g",
  },
  "ziola-prowansalskie": {
    buy: { size: 8, forms: sachet },
    name: "Zioła prowansalskie, 8\u00a0g",
  },
  "ziola-toskanskie": {
    buy: { size: 8, forms: sachet },
    name: "Zioła toskańskie lub prowansalskie, 8\u00a0g",
  },
};
