import type { BrowserContext, Page, Route } from "@playwright/test";
import { openSettings } from "./helpers.ts";
import { handle } from "../apps-script/core.ts";
import { TAB } from "../apps-script/schema.ts";
import type { CalendarItem } from "../apps-script/calendar.ts";
import {
  emptyHousehold,
  KEY_P1,
  KEY_P2,
  memoryServices,
  OWNER_EMAIL,
  PARTNER_EMAIL,
  type HandEvent,
} from "../apps-script/test-kit.ts";
import type { Raw } from "../apps-script/workbook.ts";

/**
 * The sheet script for the tests: the same logic as the real one (apps-script/core.ts) on a sheet
 * in memory, answering a POST to script.google.com with CORS headers. Google answers with a 302 to
 * script.googleusercontent.com, but Playwright does not route the request after a fulfilled
 * redirect (it went to the real Google), so the fake answers at once. The real redirect is checked
 * against the live script (AC8). Every other request that leaves the computer is blocked.
 * The calendar "Dom" is in memory too (`events()`, `addEventByHand()`): Mateusz owns it.
 */

export { KEY_P1, KEY_P2, OWNER_EMAIL, PARTNER_EMAIL, type HandEvent };

const PORT = Number(process.env.PORT ?? 4310);

export const SCRIPT_ID = "AKfycbE2eFakeScript_0123456789";
export const BAD_KEY = "c".repeat(64);

export const linkFor = (key: string) =>
  `http://127.0.0.1:${PORT}/magic-todolist/#/polacz?s=${SCRIPT_ID}&k=${key}`;

/** normal; lose-reply: applies the change but the answer is an HTML error page; down: no answer. */
export type Mode = "normal" | "lose-reply" | "down";

const CORS = { "access-control-allow-origin": "*" };
const ERROR_PAGE = "<!DOCTYPE html><html><body>Service invoked too many times</body></html>";

export const taskRow = (id: string, title: string, who = "Mateusz", status = "do zrobienia") => [
  id,
  title,
  who,
  "",
  "",
  status,
  "",
  "",
  "",
];

export class FakeScript {
  readonly services;
  mode: Mode = "normal";
  readonly actions: string[] = [];

  constructor(tasks: Raw[][] = [taskRow("t-1", "Naprawić kran")]) {
    const tabs = emptyHousehold();
    tabs[TAB.tasks].push(...tasks);
    this.services = memoryServices(tabs);
  }

  async install(context: BrowserContext): Promise<void> {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) =>
      route.abort("blockedbyclient"),
    );
    await context.route(/^https:\/\/script\.google\.com\//, (route) => this.#post(route));
  }

  async #post(route: Route): Promise<void> {
    if (this.mode === "down") {
      await route.abort("timedout");
      return;
    }
    const body = route.request().postData() ?? "";
    this.actions.push(String(JSON.parse(body).action));
    const answer = handle(body, this.services);
    await route.fulfill({
      status: 200,
      headers: CORS,
      contentType: "application/json; charset=utf-8",
      body: this.mode === "normal" ? answer : ERROR_PAGE,
    });
  }

  /** What the other person does from their phone, `minutes` after now. */
  tickAs(key: string, rowId: string, done: boolean, minutes: number): void {
    const at = new Date(Date.now() + minutes * 60_000).toISOString();
    const change = { id: `w-${minutes}`, table: "tasks", rowId, action: "update", at };
    const body = {
      v: 1,
      key,
      action: "apply",
      changes: [{ ...change, values: { done }, from: { done: !done } }],
    };
    handle(JSON.stringify(body), this.services);
  }

  rows(tab: string): Raw[][] {
    return this.services.book.dump(tab).slice(1);
  }

  /** Every event of "Dom" as Google keeps it: tags, colour, and an all-day end on the next day. */
  events(): CalendarItem[] {
    return this.services.calendar.all();
  }

  /** An event someone typed in Google Calendar (OWNER_EMAIL is Mateusz, anyone else Ania). */
  addEventByHand(event: HandEvent, creatorEmail: string = OWNER_EMAIL): string {
    return this.services.calendar.addByHand(event, creatorEmail);
  }
}

/** Connects the app through the settings panel, the way a person pastes the link. */
export async function connectInSettings(page: Page, key: string): Promise<void> {
  const dialog = page.getByRole("dialog", { name: "Ustawienia" });
  if (!(await dialog.isVisible())) await openSettings(page);
  await dialog.getByLabel(/link do arkusza/i).fill(linkFor(key));
  await dialog.getByRole("button", { name: "Połącz" }).click();
}

/** The app checks the sheet when it comes back to the screen; this is that moment. */
export async function comeBackToApp(page: Page): Promise<void> {
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
}
