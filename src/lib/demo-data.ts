import { addDays } from "./dates.ts";
import { DEFAULT_SECTIONS } from "./sections.ts";
import type { CalendarEvent, IsoDate, ShopItem, Snapshot, Task } from "./types.ts";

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
    task("t-111", "Znaleźć hydraulika do kranu", "asst", null, {
      result: [
        "Hydro-Serwis Nowak · 4,9 (212 opinii) · 2,1 km · od 150 zł",
        "Instal-Max · 4,7 (88 opinii) · 3,4 km · od 120 zł",
        "Fachowiec 24h · 4,6 (301 opinii) · 5,0 km · od 180 zł",
      ].join("\n"),
      message:
        "Dzień dobry, w kuchni cieknie kran przy baterii. Czy da się jutro między 8 a 10? Adres podam w odpowiedzi. Dziękuję!",
    }),
    task("t-112", "Pomysły na prezent dla mamy do 200 zł", "asst", null, {
      result: [
        "Ekspres do kawy przelewowy · 179 zł · dostawa w 2 dni",
        "Kurs ceramiki dla dwojga · 190 zł · voucher od razu",
        "Koc z wełny merino · 165 zł · dostawa w 3 dni",
      ].join("\n"),
    }),
    task("t-113", "Porównać ceny ferii w lutym", "asst", null),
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
      budget: [],
    },
    me: ME,
    tasks: tasks(day),
    shopping: shopping(),
    chores: [],
    expenses: [],
    events: events(day),
    statuses: [],
    calendarReady: true,
  };
}
