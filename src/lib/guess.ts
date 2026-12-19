import { readSignals, withoutQuantities, type Signals } from "./guess-words.ts";
import { isSolo, otherPerson } from "./people.ts";
import { capitalise } from "./shop.ts";
import type { Assignee, ClockTime, Household, IsoDate, PersonId } from "./types.ts";

/**
 * The quick "Dodaj" field: one line of text, and the app guesses what it is (the type), who it
 * is for and when. The chips change the type and the person; the rest stays as guessed.
 */

export type AddType = "task" | "shop" | "event";

export const ADD_TYPES: readonly { type: AddType; label: string }[] = [
  { type: "task", label: "Zadanie" },
  { type: "shop", label: "Zakupy" },
  { type: "event", label: "Wydarzenie" },
];

export const ACTION: Record<AddType, string> = {
  task: "Dodaj zadanie",
  shop: "Dodaj do zakupów",
  event: "Dodaj wydarzenie",
};

export interface GuessContext {
  today: IsoDate;
  household: Household;
  me: PersonId;
  /** The type of the screen the plus was on; used only when the text has no time. */
  hint?: AddType;
  /** The day of an event without a day in the text (the day chosen in Kalendarz); else today. */
  eventDay?: IsoDate;
  /** The time now: a time without a day that has passed today means tomorrow. */
  now?: ClockTime;
}

/** What the app understood. `text` is the title or the product. */
export interface Guess {
  type: AddType;
  text: string;
  who: Assignee;
  day: IsoDate | null;
  time: ClockTime | null;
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

/** Kalendarz always counts; Zakupy only when it is no activity. */
function screenType(signals: Signals, hint?: AddType): AddType | null {
  if (hint === "event") return hint;
  const low = withoutQuantities(signals.words).map((word) => word.toLowerCase());
  return hint === "shop" && !hasVerb(low) ? "shop" : null;
}

/** A time decides; then the screen's type; then a day or a person: a task. */
export function guessType(signals: Signals, hint?: AddType): AddType {
  if (signals.time !== null) return "event";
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
    time: signals.time,
  };
}

/** Alone everything is mine. */
export function fitWho(who: Assignee, household: Household, me: PersonId): Assignee {
  return isSolo(household) ? me : who;
}

/** The guess with the chips applied. */
export function choose(base: Guess, choice: Choice, household: Household, me: PersonId): Guess {
  const type = choice.type ?? base.type;
  return { ...base, type, who: fitWho(choice.who ?? base.who, household, me) };
}

/** "Ty", the other person and "Razem"; none for shopping or alone. */
export function personChoices(
  type: AddType,
  household: Household,
  me: PersonId,
): { who: Assignee; label: string }[] {
  const other = otherPerson(household, me);
  if (type === "shop" || !other) return [];
  return [
    { who: me, label: "Ty" },
    { who: other.id, label: other.name },
    { who: "both", label: "Razem" },
  ];
}

/** The colour of the dot: the person's, shopping is shared ("both"). */
export function dotOf(item: Guess): Assignee {
  return item.type === "shop" ? "both" : item.who;
}
