import type { Stamp } from "../src/lib/actions.ts";
import type { ApplyResult, Change } from "../src/lib/protocol.ts";
import type { Snapshot } from "../src/lib/types.ts";
import { handle, type Services } from "./core.ts";
import { TAB } from "./schema.ts";
import { emptyHousehold, KEY_P1, memoryServices } from "./test-kit.ts";
import type { Raw } from "./workbook.ts";

/** Requests to the script logic for Vitest, on a household fixed at 8 December 2026, 10:30 local. */

export const NOW = new Date(2026, 11, 8, 10, 30);
export const TODAY = "2026-12-08";

let counter = 0;

/** A change made on the phone `minutes` after NOW. */
export function stamp(minutes = 0): Stamp {
  counter += 1;
  return { id: `ch-${counter}`, at: new Date(NOW.getTime() + minutes * 60_000).toISOString() };
}

export function household(extra: Record<string, Raw[][]> = {}) {
  const tabs = emptyHousehold();
  for (const [tab, rows] of Object.entries(extra)) tabs[tab].push(...rows.map((row) => [...row]));
  return memoryServices(tabs, () => NOW);
}

export type Household = ReturnType<typeof household>;

function call(services: Services, body: object) {
  const reply = JSON.parse(handle(JSON.stringify({ v: 1, ...body }), services));
  if (!reply.ok) throw new Error(`script refused: ${reply.error}`);
  return reply.data;
}

export const load = (services: Services, key = KEY_P1): Snapshot =>
  call(services, { key, action: "load" });

export const apply = (services: Services, changes: Change[], key = KEY_P1): ApplyResult =>
  call(services, { key, action: "apply", changes });

export const rows = (services: Household, tab: string) => services.book.dump(tab).slice(1);

export const history = (services: Household) =>
  rows(services, TAB.history).map((row) => String(row[2]));

/** One cell of the row with `id`, by column name. */
export function cell(services: Household, tab: string, id: string, column: string): Raw {
  const [header, ...body] = services.book.dump(tab);
  const row = body.find((item) => item[header.indexOf("id")] === id);
  return row?.[header.indexOf(column)] ?? null;
}
