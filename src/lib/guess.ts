import { readSignals, withoutQuantities, type Signals } from "./guess-words.ts";
import { isSolo, otherPerson } from "./people.ts";
import { capitalise } from "./shop.ts";
import type { Assignee, ClockTime, Household, IsoDate, PersonId } from "./types.ts";

/**
 * The quick "Dodaj" field: one line of text, and the app guesses what it is (the type), who it
 * is for and when. The chips change the type and the person; the rest stays as guessed.
 */

export type AddType = "task" | "shop" | "event" | "chore" | "expense";

export const ADD_TYPES: readonly { type: AddType; label: string }[] = [
  { type: "task", label: "Zadanie" },
  { type: "shop", label: "Zakupy" },
  { type: "event", label: "Wydarzenie" },
  { type: "expense", label: "Wydatek" },
  { type: "chore", label: "Obowiązek" },
];

export const ACTION: Record<AddType, string> = {
  task: "Dodaj zadanie",
  shop: "Dodaj do zakupów",
  event: "Dodaj wydarzenie",
  expense: "Dodaj wydatek",
  chore: "Dodaj obowiązek",
};

export interface GuessContext {
  today: IsoDate;
  household: Household;
  me: PersonId;
  /**
   * The type of the screen the plus was on; used only when the text has no time, amount or
   * repeat. Budżet's "expense" needs an amount anyway, so there the normal guess decides.
   */
  hint?: AddType;
  /** The day of an event without a day in the text (the day chosen in Kalendarz); else today. */
  eventDay?: IsoDate;
  /** The time now: a time without a day that has passed today means tomorrow. */
  now?: ClockTime;
}

/** What the app understood. `text` is the title, the product, the chore or the expense note. */
export interface Guess {
  type: AddType;
  text: string;
  who: Assignee;
  day: IsoDate | null;
  /** 0 (Monday) to 6 when `day` came from a weekday name. */
  weekday: number | null;
  time: ClockTime | null;
  amount: number | null;
  everyDays: number | null;
}

/** What the chips changed; unset keeps the guess. */
export interface Choice {
  type?: AddType;
  who?: Assignee;
}

const BUY = new Set(["kupić", "kupic", "kup"]);
const VERB = /(?:ć|[aeiyu]c|[sśzź]c|anie|enie|ęcie|ecie|ycie|icie|ucie)$/;

function hasVerb(low: readonly string[]): boolean {
  return low.some((word) => VERB.test(word));
}

/** "kupić mleko", or one or two words with no verb ("mleko", "papier toaletowy", "mąka 1 kg"). */
export function looksLikeShopping(words: readonly string[]): boolean {
  const low = withoutQuantities(words).map((word) => word.toLowerCase());
  if (low.length > 1 && BUY.has(low[0])) return true;
  return low.length > 0 && low.length <= 2 && !hasVerb(low);
}

/** Kalendarz always counts; Obowiązki only without a day; Zakupy only when it is no activity. */
function screenType(signals: Signals, hint?: AddType): AddType | null {
  if (hint === "event") return hint;
  if (hint === "chore") return signals.day === null ? hint : null;
  const low = withoutQuantities(signals.words).map((word) => word.toLowerCase());
  return hint === "shop" && !hasVerb(low) ? "shop" : null;
}

/** A repeat, a time or an amount decide; then the screen's type; then a day or a person: a task. */
export function guessType(signals: Signals, hint?: AddType): AddType {
  if (signals.everyDays !== null) return "chore";
  if (signals.time !== null) return "event";
  if (signals.amount !== null) return "expense";
  const screen = screenType(signals, hint);
  if (screen) return screen;
  if (signals.day !== null || signals.who !== null) return "task";
  return looksLikeShopping(signals.words) ? "shop" : "task";
}

/** " ,dentysta  u mamy " -> "Dentysta u mamy". */
export function tidy(text: string): string {
  return capitalise(text.replace(/\s+/g, " ").replace(/^[\s,;:-]+|[\s,;:-]+$/g, ""));
}

/** The product without a leading "kupić": "kupić mleko" -> "Mleko". */
export function shopName(text: string): string {
  const [first, ...rest] = text.split(" ");
  return rest.length > 0 && BUY.has(first.toLowerCase()) ? tidy(rest.join(" ")) : text;
}

/** Null for an empty field. */
export function guess(raw: string, context: GuessContext): Guess | null {
  if (raw.trim() === "") return null;
  const people = isSolo(context.household) ? [] : context.household.people;
  const signals = readSignals(raw, context.today, people);
  return {
    type: guessType(signals, context.hint),
    text: tidy(signals.words.join(" ")),
    who: signals.who ?? context.me,
    day: signals.day,
    weekday: signals.weekday,
    time: signals.time,
    amount: signals.amount,
    everyDays: signals.everyDays,
  };
}

/** Chores and expenses belong to one person ("Razem" becomes me); alone everything is mine. */
export function fitWho(type: AddType, who: Assignee, household: Household, me: PersonId) {
  if (isSolo(household)) return me;
  return who === "both" && (type === "chore" || type === "expense") ? me : who;
}

/** The guess with the chips applied. */
export function choose(base: Guess, choice: Choice, household: Household, me: PersonId): Guess {
  const type = choice.type ?? base.type;
  return { ...base, type, who: fitWho(type, choice.who ?? base.who, household, me) };
}

/** "Ty", the other person and "Razem" (no "Razem" for chores and expenses); none for shopping or alone. */
export function personChoices(
  type: AddType,
  household: Household,
  me: PersonId,
): { who: Assignee; label: string }[] {
  const other = otherPerson(household, me);
  if (type === "shop" || !other) return [];
  const people = [
    { who: me, label: "Ty" },
    { who: other.id, label: other.name },
  ];
  return type === "task" || type === "event"
    ? [...people, { who: "both", label: "Razem" }]
    : people;
}

/** The colour of the dot: the person's, shopping is shared ("both"). */
export function dotOf(item: Guess): Assignee {
  return item.type === "shop" ? "both" : item.who;
}
