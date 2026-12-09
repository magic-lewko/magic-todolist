import type { IsoDate } from "../types.ts";
import { DEFAULT_SHAKE } from "./data/shakes.ts";
import { texts } from "./data/texts.ts";
import { PLAN_LIST, type Member, type Saved } from "./model.ts";
import { cookingDaysFrom, lastDay } from "./plan-dates.ts";
import {
  isDay,
  isRecord,
  readBases,
  readMember,
  readShakes,
  readShakeSwaps,
  records,
  strings,
} from "./saved-read.ts";

/**
 * The plan saved on this phone, a backup file and a plan link. Past days, swaps and ticks are no
 * use, so a load drops them; a plan that has ended gives way to a new one of the same length from
 * the next cooking. A backup is read the same way. The key of the recipe book never goes in.
 */

const LENGTHS: readonly number[] = texts.when.lengths;

export function firstCooking(today: IsoDate): IsoDate {
  return cookingDaysFrom(today, 1)[0];
}

export function freshSaved(members: Member[], today: IsoDate): Saved {
  return {
    members,
    start: firstCooking(today),
    length: 30,
    off: [],
    swaps: {},
    checked: [],
    own: false,
    hidden: [],
    bases: {},
    folded: ["eats", "dishes"],
    shakes: [],
    shakeSwaps: [],
    blockShake: DEFAULT_SHAKE,
  };
}

/** The lists of foods and dishes are settings: they start folded, also on older saves. */
function readFolded(raw: Record<string, unknown>): string[] {
  if (!Array.isArray(raw.folded)) return ["eats", "dishes"];
  return [...strings(raw.folded), ...(raw.hidden === undefined ? ["dishes"] : [])];
}

function readLength(x: unknown): number {
  return typeof x === "number" && LENGTHS.includes(x) ? x : 30;
}

function dated(today: IsoDate, running: boolean) {
  return (key: string): boolean => {
    const head = key.split(":")[0];
    return head === PLAN_LIST ? running : head >= today;
  };
}

function readSwaps(x: unknown, keep: (key: string) => boolean): Record<string, string> {
  if (!isRecord(x)) return {};
  const entries = Object.entries(x).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && keep(entry[0]),
  );
  return Object.fromEntries(entries);
}

function fromRaw(raw: Record<string, unknown>, members: Member[], today: IsoDate): Saved {
  const length = readLength(raw.length);
  const running = isDay(raw.start) && lastDay(raw.start, length) >= today;
  const keep = dated(today, running);
  return {
    members,
    start: running && isDay(raw.start) ? raw.start : firstCooking(today),
    length,
    off: strings(raw.off).filter((day) => day >= today),
    swaps: readSwaps(raw.swaps, keep),
    checked: strings(raw.checked).filter(keep),
    own: raw.own === true,
    hidden: strings(raw.hidden),
    bases: readBases(raw.bases),
    folded: readFolded(raw),
    shakes: readShakes(raw.shakes),
    shakeSwaps: readShakeSwaps(raw.shakeSwaps, today),
    blockShake: typeof raw.blockShake === "string" ? raw.blockShake : DEFAULT_SHAKE,
  };
}

function membersOf(raw: Record<string, unknown>): Member[] {
  const family = strings(raw.skip);
  return records(raw.members).map((member) => readMember(member, family));
}

/** A saved plan, or a fresh one with `defaults` when there is none or it cannot be read. */
export function readSaved(json: string | null, defaults: () => Member[], today: IsoDate): Saved {
  try {
    const raw: unknown = JSON.parse(json ?? "null");
    const members = isRecord(raw) ? membersOf(raw) : [];
    if (!isRecord(raw) || !members.length) return freshSaved(defaults(), today);
    return fromRaw(raw, members, today);
  } catch {
    return freshSaved(defaults(), today);
  }
}

/** A backup read back in, also an old one with a key in it (the key is left out), or null. */
export function restore(text: string, today: IsoDate): Saved | null {
  try {
    const raw: unknown = JSON.parse(text);
    if (!isRecord(raw) || raw.app !== "jedzonko" || raw.kind !== "backup") return null;
    const data = raw.data;
    const members = isRecord(data) ? membersOf(data) : [];
    if (!isRecord(data) || !members.length) return null;
    return fromRaw(data, members, today);
  } catch {
    return null;
  }
}

/** The backup file, or with no time the same as short as it gets, for a link. */
export function backupText(saved: Saved, exported?: string): string {
  const backup = { app: "jedzonko", kind: "backup", version: 1, exported, data: saved };
  return JSON.stringify(backup, null, exported ? 1 : undefined);
}
