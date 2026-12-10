/// <reference types="google-apps-script" />
import { TAG_KEYS, type CalendarItem } from "./calendar.ts";

/**
 * An event of the Calendar API (the advanced service "Calendar"), read in the household's time zone,
 * as the script logic sees it. Pure, so Vitest checks it without Google.
 */

type ApiEvent = GoogleAppsScript.Calendar.Schema.Event;

/** "2026-12-08T08:00:00+01:00" asked in the household's zone: the local date and time as they are. */
const apiMoment = (when: GoogleAppsScript.Calendar.Schema.EventDateTime | undefined) =>
  when?.date
    ? { date: when.date, time: "00:00" }
    : { date: (when?.dateTime ?? "").slice(0, 10), time: (when?.dateTime ?? "").slice(11, 16) };

function apiTags(event: ApiEvent): Record<string, string> {
  const all = { ...event.extendedProperties?.shared, ...event.extendedProperties?.private };
  return Object.fromEntries(Object.entries(all).filter(([key]) => TAG_KEYS.includes(key)));
}

/** A recurring event repeats its iCalUID, so each of its days keeps its own API id. */
export function fromApi(event: ApiEvent): CalendarItem {
  return {
    id: (event.recurringEventId ? event.id : event.iCalUID) ?? event.id ?? "",
    title: event.summary ?? "",
    place: event.location ?? "",
    allDay: Boolean(event.start?.date),
    start: apiMoment(event.start),
    end: apiMoment(event.end),
    color: event.colorId ?? "",
    tags: apiTags(event),
    creators: event.creator?.email ? [event.creator.email] : [],
  };
}
