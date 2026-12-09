import { DEFAULT_BUDGET } from "./budget.ts";
import { addDays } from "./dates.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";
import type { CalendarEvent, Chore, Expense, IsoDate, ShopItem, Snapshot, Task } from "./types.ts";

/** Sample household for the demo mode. Dates are relative to `day`, so the demo always looks current. */

const ME = "p1";
const PARTNER = "p2";

function tasks(day: IsoDate): Task[] {
  const at = `${day} 08:00`;
  const task = (
    id: string,
    title: string,
    who: Task["who"],
    offset: number | null,
    extra: Partial<Task> = {},
  ): Task => ({
    id,
    title,
    who,
    due: offset === null ? null : addDays(day, offset),
    time: null,
    done: false,
    inCalendar: false,
    changedBy: ME,
    changedAt: at,
    ...extra,
  });
  return [
    task("t-101", "Zapłacić rachunek za prąd", ME, -2),
    task("t-102", "Zadzwonić do hydraulika w sprawie kranu", ME, 0),
    task("t-103", "Odebrać paczkę z paczkomatu", PARTNER, 0),
    task("t-104", "Wymienić żarówkę w łazience", ME, 1),
    task("t-105", "Zawieźć auto na przegląd", ME, 2, { time: "09:00", inCalendar: true }),
    task("t-106", "Zamówić choinkę", "both", 4),
    task("t-107", "Kupić prezent dla mamy", "both", 7),
    task("t-108", "Odnowić ubezpieczenie mieszkania", PARTNER, 12),
    task("t-109", "Oddać książki do biblioteki", PARTNER, -1, { done: true }),
    task("t-110", "Zaplanować ferie", "both", null),
  ];
}

function shopping(): ShopItem[] {
  const item = (id: string, name: string, quantity: string, section: string, bought = false) => ({
    id,
    name,
    quantity,
    section,
    bought,
    addedBy: id.endsWith("1") || id.endsWith("4") ? ME : PARTNER,
  });
  return [
    item("s-201", "Pomidory", "1 kg", "Warzywa i owoce"),
    item("s-202", "Banany", "", "Warzywa i owoce"),
    item("s-203", "Chleb żytni", "", "Pieczywo"),
    item("s-204", "Mleko", "2 l", "Nabiał"),
    item("s-205", "Jajka", "10 szt.", "Nabiał"),
    item("s-206", "Masło", "", "Nabiał", true),
    item("s-207", "Kawa ziarnista", "1 kg", "Spiżarnia"),
    item("s-208", "Papier do pieczenia", "", "Spiżarnia", true),
    item("s-209", "Płyn do naczyń", "", "Chemia"),
  ];
}

function chores(day: IsoDate): Chore[] {
  const chore = (
    id: string,
    name: string,
    everyDays: number,
    daysAgo: number,
    nextTurn: string,
  ) => ({
    id,
    name,
    everyDays,
    lastDone: addDays(day, -daysAgo),
    lastBy: nextTurn === ME ? PARTNER : ME,
    nextTurn,
  });
  return [
    chore("c-301", "Wynieść śmieci", 7, 7, ME),
    chore("c-302", "Pranie ręczników i pościeli", 7, 6, PARTNER),
    chore("c-303", "Odkurzanie mieszkania", 7, 5, ME),
    chore("c-304", "Podlać kwiaty", 3, 2, ME),
    chore("c-305", "Umyć lodówkę", 30, 36, PARTNER),
    chore("c-306", "Wymienić filtr w dzbanku", 30, 18, ME),
  ];
}

function expenses(day: IsoDate): Expense[] {
  const expense = (
    id: string,
    daysAgo: number,
    amount: number,
    category: string,
    note: string,
    paidBy: string,
  ): Expense => ({
    id,
    date: addDays(day, -daysAgo),
    amount,
    category,
    note,
    paidBy,
    addedBy: paidBy,
  });
  return [
    expense("w-401", 12, 18_450, "Jedzenie", "Zakupy na tydzień", ME),
    expense("w-402", 9, 32_000, "Rachunki", "Prąd", PARTNER),
    expense("w-403", 6, 12_990, "Ubrania", "Buty zimowe dla Kuby", PARTNER),
    expense("w-404", 4, 24_000, "Transport", "Paliwo", ME),
    expense("w-405", 2, 8_650, "Rozrywka", "Kino i popcorn", PARTNER),
    expense("w-406", 1, 15_620, "Jedzenie", "Biedronka", ME),
    expense("w-407", 0, 4_590, "Zdrowie", "Apteka", ME),
  ];
}

function events(day: IsoDate): CalendarEvent[] {
  const event = (
    id: string,
    who: CalendarEvent["who"],
    title: string,
    place: string,
    offset: number,
    start: string,
    end: string,
  ): CalendarEvent => {
    const date = addDays(day, offset);
    return { id, who, title, place, date, endDate: date, start, end };
  };
  return [
    event("e-1", ME, "Praca", "Biuro", 0, "08:00", "16:30"),
    event("e-2", ME, "Siłownia", "Klub fitness", 0, "18:00", "19:15"),
    event("e-3", PARTNER, "Praca zdalna", "Dom", 0, "09:00", "15:00"),
    event("e-4", PARTNER, "Dentysta", "Przychodnia", 0, "15:30", "16:30"),
    event("e-5", "both", "Kolacja u rodziców", "U rodziców", 0, "19:30", "21:30"),
    event("e-6", ME, "Praca", "Biuro", 1, "08:00", "16:30"),
    event("e-7", "both", "Kurier z meblami", "Dom", 1, "17:30", "19:00"),
    event("e-8", ME, "Zawieźć auto na przegląd", "Warsztat", 2, "09:00", "10:00"),
    {
      id: "e-9",
      who: PARTNER,
      title: "Wyjazd służbowy",
      place: "Kraków",
      date: addDays(day, 3),
      endDate: addDays(day, 4),
      start: null,
      end: null,
    },
  ];
}

export function demoSnapshot(day: IsoDate): Snapshot {
  return {
    household: {
      mode: "duo",
      people: [
        { id: ME, name: "Ola" },
        { id: PARTNER, name: "Kuba" },
      ],
      sections: [...DEFAULT_SECTIONS],
      budget: DEFAULT_BUDGET.map((line) => ({ ...line })),
    },
    me: ME,
    tasks: tasks(day),
    shopping: shopping(),
    chores: chores(day),
    expenses: expenses(day),
    events: events(day),
    statuses: [],
    calendarReady: true,
  };
}
