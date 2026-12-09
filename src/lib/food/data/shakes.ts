import type { Per } from "./foods.ts";

/**
 * Shakes for the days when nobody wants to eat: one glass, made in a blender in a few minutes.
 * Written for this app; kcal and protein are counted from the foods, never typed in.
 */

export type ShakeGroup = "protein" | "health" | "own";

export interface Shake {
  id: string;
  name: string;
  group: ShakeGroup;
  /** Grams of each food in one glass. Water is in the steps only. */
  per: Per;
  steps: string[];
}

export const shakeGroups: { id: ShakeGroup; name: string }[] = [
  { id: "protein", name: "Białkowe" },
  { id: "health", name: "Zdrowotne" },
  { id: "own", name: "Twoje" },
];

/** The shake of the day planner's shake block until someone picks another. */
export const DEFAULT_SHAKE = "whey";

export const shakes: Shake[] = [
  {
    id: "whey",
    name: "Odżywka z wodą",
    group: "protein",
    per: { whey: 30 },
    steps: ["Miarka odżywki i szklanka zimnej wody do shakera.", "Wstrząśnij przez 15 sekund."],
  },
  {
    id: "cocoaBanana",
    name: "Kakaowy z bananem i płatkami",
    group: "protein",
    per: { milk: 250, banana: 120, oats: 30, cocoa: 8, whey: 30 },
    steps: [
      "Do blendera: mleko, banan w kawałkach, płatki, kakao i miarka odżywki.",
      "Miksuj minutę, aż płatki się rozdrobnią.",
    ],
  },
  {
    id: "kefirBerry",
    name: "Kefir z owocami leśnymi i skyrem",
    group: "protein",
    per: { kefir: 300, skyr: 150, berries: 150, oats: 20, honey: 10 },
    steps: [
      "Do blendera: kefir, skyr, mrożone owoce, płatki i miód.",
      "Miksuj minutę. Za gęsty? Dolej trochę wody.",
    ],
  },
  {
    id: "strawberrySkyr",
    name: "Truskawkowy ze skyrem",
    group: "protein",
    per: { skyr: 150, strawberries: 150, milk: 200, banana: 60, oats: 20 },
    steps: [
      "Truskawki wyjmij z zamrażarki 10 minut wcześniej.",
      "Do blendera: skyr, mleko, truskawki, pół banana i płatki. Miksuj minutę.",
    ],
  },
  {
    id: "peanutBanana",
    name: "Bananowy z masłem orzechowym",
    group: "protein",
    per: { milk: 300, banana: 120, peanut: 30, whey: 30 },
    steps: [
      "Do blendera: mleko, banan, 2 łyżki masła orzechowego i miarka odżywki.",
      "Miksuj pół minuty. Najlepszy z bananem z zamrażarki.",
    ],
  },
  {
    id: "green",
    name: "Zielony: szpinak, kiwi, jabłko i imbir",
    group: "health",
    per: { babySpinach: 50, kiwi: 150, apple: 180, ginger: 5, lemon: 20, chia: 12 },
    steps: [
      "Kiwi obierz, jabłko pokrój bez gniazda nasiennego.",
      "Do blendera: 2 garście szpinaku, owoce, plasterek imbiru, sok z pół cytryny, łyżka chia i szklanka zimnej wody.",
      "Miksuj minutę. Pij od razu, bo ciemnieje.",
    ],
  },
  {
    id: "beetBerry",
    name: "Buraczany z owocami leśnymi",
    group: "health",
    per: { beet: 150, berries: 150, banana: 60, kefir: 200, lemon: 10 },
    steps: [
      "Gotowany burak pokrój w kostkę.",
      "Do blendera: burak, mrożone owoce, pół banana, kefir i łyżka soku z cytryny.",
      "Miksuj minutę.",
    ],
  },
  {
    id: "goldenMilk",
    name: "Złote mleko na ciepło",
    group: "health",
    per: { milk: 300, turmeric: 3, cinnamon: 2, ginger: 5, honey: 10 },
    steps: [
      "Do garnka: mleko, łyżeczka kurkumy, szczypta cynamonu i starty imbir.",
      "Podgrzewaj 5 minut i mieszaj, nie gotuj.",
      "Zdejmij z ognia i dodaj łyżeczkę miodu.",
    ],
  },
  {
    id: "applePie",
    name: "Szarlotkowy: jabłko, płatki i cynamon",
    group: "health",
    per: { apple: 180, oats: 30, yogurt: 200, cinnamon: 2, honey: 10 },
    steps: [
      "Jabłko pokrój bez gniazda nasiennego, ze skórką.",
      "Do blendera: jabłko, jogurt, płatki, cynamon, miód i pół szklanki wody. Miksuj minutę.",
    ],
  },
  {
    id: "berryChia",
    name: "Owoce leśne z chia",
    group: "health",
    per: { berries: 150, yogurt: 200, milk: 100, chia: 12, honey: 10 },
    steps: [
      "Do blendera: mrożone owoce, jogurt, mleko i miód. Miksuj minutę.",
      "Wmieszaj łyżkę chia i odstaw na 5 minut, zgęstnieje.",
    ],
  },
];
