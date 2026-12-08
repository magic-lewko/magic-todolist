import { ALL_SHOWN, type Shown } from "./calendar.ts";
import type { IsoDate } from "./types.ts";

/**
 * What the Kalendarz screen shows: the selected day (null = today) and the chips that are on.
 * Kept while the user switches tabs; the form "Dodaj wydarzenie" reads and sets the day.
 */
class CalendarView {
  day = $state<IsoDate | null>(null);
  shown = $state<Shown>({ ...ALL_SHOWN });
}

export const calendarView = new CalendarView();
