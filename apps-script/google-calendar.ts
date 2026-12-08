/// <reference types="google-apps-script" />
import type { IsoDate } from "../src/lib/types.ts";
import { fromApi } from "./calendar-api.ts";
import {
  TAG_KEYS,
  type CalendarItem,
  type CalendarPort,
  type LocalTime,
  type NewItem,
} from "./calendar.ts";

/**
 * The calendar "Dom" through CalendarApp. Its id is the script property "calendar_id", saved by
 * "Przygotuj arkusz" (setup.ts). Timed events use the sheet's time zone, like every time in the
 * sheet. All-day dates are midnight in the script's time zone, as CalendarApp gives and takes them.
 */

type GoogleCalendar = GoogleAppsScript.Calendar.Calendar;
type GoogleEvent = GoogleAppsScript.Calendar.CalendarEvent;
type GoogleDate = GoogleAppsScript.Base.Date;

export const CALENDAR_PROPERTY = "calendar_id";
export const CALENDAR_NAME = "Dom";

interface Zones {
  sheet: string;
  script: string;
}

export function savedCalendarId(): string | null {
  return PropertiesService.getScriptProperties().getProperty(CALENDAR_PROPERTY);
}

function toItem(event: GoogleEvent, zones: Zones): CalendarItem {
  const day = (date: GoogleDate): LocalTime => ({
    date: Utilities.formatDate(date, zones.script, "yyyy-MM-dd"),
    time: "00:00",
  });
  const moment = (date: GoogleDate): LocalTime => ({
    date: Utilities.formatDate(date, zones.sheet, "yyyy-MM-dd"),
    time: Utilities.formatDate(date, zones.sheet, "HH:mm"),
  });
  const allDay = event.isAllDayEvent();
  const tags: Record<string, string> = {};
  for (const key of event.getAllTagKeys()) {
    if (TAG_KEYS.includes(key)) tags[key] = event.getTag(key);
  }
  return {
    id: event.getId(),
    title: event.getTitle(),
    place: event.getLocation(),
    allDay,
    start: allDay ? day(event.getAllDayStartDate()) : moment(event.getStartTime()),
    end: allDay ? day(event.getAllDayEndDate()) : moment(event.getEndTime()),
    color: event.getColor(),
    tags,
    creators: event.getCreators(),
  };
}

/** One request to the Calendar API per 250 events, instead of a call per event field. */
function listByApi(id: string, from: Date, to: Date, sheetZone: string): CalendarItem[] {
  const api = typeof Calendar === "undefined" ? undefined : Calendar?.Events;
  if (!api) throw new Error("The Calendar API service is off in appsscript.json.");
  const items: CalendarItem[] = [];
  let pageToken: string | undefined;
  do {
    const page = api.list(id, {
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      singleEvents: true,
      maxResults: 250,
      timeZone: sheetZone,
      pageToken,
    });
    for (const event of page.items ?? []) {
      if (event.status !== "cancelled") items.push(fromApi(event));
    }
    pageToken = page.nextPageToken;
  } while (pageToken);
  return items;
}

function dress(event: GoogleEvent, item: NewItem): void {
  if (item.color) event.setColor(item.color);
  for (const [key, value] of Object.entries(item.tags)) event.setTag(key, value);
}

/** Null until "Przygotuj arkusz" made the calendar. The calendar opens on the first use. */
export function googleCalendar(sheetZone: () => string): CalendarPort | null {
  const id = savedCalendarId();
  if (!id) return null;
  let opened: GoogleCalendar | null = null;
  let zones: Zones | null = null;
  const known = new Map<string, GoogleEvent>();
  const open = (): GoogleCalendar => {
    opened ??= CalendarApp.getCalendarById(id);
    if (!opened) throw new Error("The calendar Dom is gone; run Przygotuj arkusz again.");
    return opened;
  };
  const zone = () => (zones ??= { sheet: sheetZone(), script: Session.getScriptTimeZone() });
  const at = (time: LocalTime) =>
    Utilities.parseDate(`${time.date} ${time.time}`, zone().sheet, "yyyy-MM-dd HH:mm");
  const day = (date: IsoDate) => Utilities.parseDate(date, zone().script, "yyyy-MM-dd");
  const event = (eventId: string): GoogleEvent | null => {
    const found = known.get(eventId) ?? open().getEventById(eventId);
    if (found) known.set(eventId, found);
    return found;
  };
  return {
    list(from, to) {
      const start = at({ date: from, time: "00:00" });
      const end = at({ date: to, time: "00:00" });
      try {
        return listByApi(id, start, end, zone().sheet);
      } catch (error) {
        console.warn("Calendar API failed, reading event by event", error);
        return open()
          .getEvents(start, end)
          .map((item) => toItem(item, zone()));
      }
    },
    get(eventId) {
      const found = event(eventId);
      return found ? toItem(found, zone()) : null;
    },
    create(item) {
      const options = { location: item.place };
      const created = item.allDay
        ? open().createAllDayEvent(item.title, day(item.start.date), day(item.end.date), options)
        : open().createEvent(item.title, at(item.start), at(item.end), options);
      dress(created, item);
      known.set(created.getId(), created);
      return created.getId();
    },
    update(eventId, item) {
      const found = event(eventId);
      if (!found) throw new Error("The event is gone.");
      found.setTitle(item.title);
      if (item.allDay) found.setAllDayDates(day(item.start.date), day(item.end.date));
      else found.setTime(at(item.start), at(item.end));
      dress(found, item);
    },
    remove(eventId) {
      event(eventId)?.deleteEvent();
      known.delete(eventId);
    },
    ownerEmail: () => CalendarApp.getDefaultCalendar().getId(),
  };
}
