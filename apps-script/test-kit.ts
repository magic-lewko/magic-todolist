import { toIsoDate } from "../src/lib/dates.ts";
import type { Services } from "./core.ts";
import { HEADERS, TAB } from "./schema.ts";
import { memoryWorkbook, type MemoryWorkbook, type Raw } from "./workbook.ts";

/** A household sheet in memory for Vitest and the e2e fake script. Same tabs as the real template. */

export const KEY_P1 = "a".repeat(64);
export const KEY_P2 = "b".repeat(64);

export function emptyHousehold(
  names: [string, string] = ["Mateusz", "Ania"],
): Record<string, Raw[][]> {
  const tabs: Record<string, Raw[][]> = {};
  for (const [tab, header] of Object.entries(HEADERS)) tabs[tab] = [[...header]];
  tabs[TAB.settings].push(
    ["tryb", "para", ""],
    ["osoba_1", names[0], ""],
    ["osoba_2", names[1], ""],
  );
  return tabs;
}

export function localTime(date: Date) {
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return { date: toIsoDate(date), time };
}

export interface FakeServices extends Services {
  book: MemoryWorkbook;
  busy: boolean;
}

export function memoryServices(
  tabs: Record<string, Raw[][]>,
  now = () => new Date(),
): FakeServices {
  let counter = 0;
  const services: FakeServices = {
    book: memoryWorkbook(tabs),
    busy: false,
    keys: () => ({ p1: KEY_P1, p2: KEY_P2 }),
    local: localTime,
    newId: (prefix) => `${prefix}-auto${(counter += 1)}`,
    now,
    exclusive: (work) => (services.busy ? "busy" : work()),
  };
  return services;
}
