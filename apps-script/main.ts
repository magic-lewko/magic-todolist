/// <reference types="google-apps-script" />
import { handle } from "./core.ts";
import { googleServices } from "./google.ts";
import {
  ensureTabs,
  onEdit,
  onOpen,
  replaceLink,
  setup,
  showCalendarHelp,
  showLinks,
} from "./setup.ts";

/**
 * Entry points of the bundle. scripts/build-script.ts adds top-level functions with the same names,
 * because Apps Script calls only top-level functions (web app, menu, triggers).
 */

export function doPost(event: GoogleAppsScript.Events.DoPost) {
  let text: string;
  try {
    ensureTabs();
    text = handle(event?.postData?.contents ?? "", googleServices());
  } catch (error) {
    console.error(error);
    text = JSON.stringify({ v: 1, ok: false, error: "internal" });
  }
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

export const replaceLinkPerson1 = () => replaceLink("p1");
export const replaceLinkPerson2 = () => replaceLink("p2");

export { onEdit, onOpen, setup, showCalendarHelp, showLinks };
