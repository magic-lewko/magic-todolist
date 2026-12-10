<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { calendarWindow } from "../lib/calendar.ts";
  import { calendarView } from "../lib/calendar-view.svelte.ts";
  import { localDateTime, today } from "../lib/dates.ts";
  import { chosenDate, startDay } from "../lib/event-form.ts";
  import { describe, eventOf, problemOf } from "../lib/guess-items.ts";
  import { addChange, SCREEN_OF } from "../lib/guess-save.ts";
  import {
    ACTION,
    ADD_TYPES,
    choose,
    dotOf,
    guess,
    personChoices,
    type AddType,
    type Choice,
    type Guess,
    type GuessContext,
  } from "../lib/guess.ts";
  import { perform, rowId, stamp } from "../lib/session.ts";
  import { hashFor } from "../lib/tabs.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot, hint, onDone }: { snapshot: Snapshot; hint: AddType; onDone: () => void } =
    $props();

  const day = today();
  const clock = localDateTime(new Date()).slice(11);
  const calendarDay = app.tab === "kalendarz" ? calendarView.day : null;
  const eventDay = chosenDate(startDay(calendarDay, day, calendarWindow(day)), day);

  let text = $state("");
  let choice = $state<Choice>({});
  let busy = $state(false);

  const context: GuessContext = $derived({
    today: day,
    household: snapshot.household,
    me: snapshot.me,
    hint,
    eventDay,
    now: clock,
  });
  const base = $derived(guess(text, context));
  const item = $derived(base && choose(base, choice, snapshot.household, snapshot.me));
  const problem = $derived(item && problemOf(item, context));
  const people = $derived(item ? personChoices(item.type, snapshot.household, snapshot.me) : []);
  const dot = $derived(item ? dotOf(item) : "");

  function focusOnOpen(input: HTMLInputElement): void {
    input.autofocus = true;
    if (input.closest("dialog")?.open) input.focus();
  }

  async function add(current: Guess): Promise<void> {
    busy = true;
    try {
      await perform(addChange(current, context, { row: rowId, stamp: stamp(), now: new Date() }));
      if (current.type === "event") calendarView.day = eventOf(current, context).date;
      onDone();
      const screen = SCREEN_OF[current.type];
      if (app.tab !== screen) location.hash = hashFor(screen);
    } finally {
      busy = false;
    }
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (item && !problem && !busy) void add(item);
  }

  function details(): void {
    app.sheet = item
      ? { kind: "add", type: item.type, full: true, draft: item }
      : { kind: "add", type: hint, full: true };
  }
</script>

<form onsubmit={submit}>
  <input
    class="smart"
    bind:value={text}
    placeholder="Co dodać?"
    aria-label="Co dodać?"
    autocomplete="off"
    enterkeyhint="done"
    {@attach focusOnOpen}
  />
  <p class="guess" class:empty={!item} aria-live="polite">
    <i class="dot {dot}" aria-hidden="true"></i>
    <span>
      {item ? describe(item, context) : "Wpisz po swojemu. Apka zgadnie, gdzie to trafi."}
    </span>
  </p>
  {#if item}
    {@const current = item}
    <div class="chips" role="group" aria-label="Typ">
      {#each ADD_TYPES as option (option.type)}
        <button
          type="button"
          aria-pressed={current.type === option.type}
          onclick={() => (choice = { ...choice, type: option.type })}
        >
          {option.label}
        </button>
      {/each}
    </div>
    {#if people.length > 0}
      <div class="chips" role="group" aria-label="Kto">
        {#each people as option (option.who)}
          <button
            type="button"
            aria-pressed={current.who === option.who}
            onclick={() => (choice = { ...choice, who: option.who })}
          >
            {option.label}
          </button>
        {/each}
      </div>
    {/if}
  {/if}
  <button class="go" type="submit" disabled={!item || problem !== null || busy}>
    {item ? ACTION[item.type] : "Dodaj"}
  </button>
  <button class="more" type="button" onclick={details}>Szczegóły</button>
</form>

<style>
  .smart {
    width: 100%;
    padding: 4px 0 10px;
    border: 0;
    border-radius: 0;
    background: transparent;
    font: 600 27px/1.2 var(--title);
    letter-spacing: -0.015em;
    caret-color: var(--p1);
  }

  .smart::placeholder {
    color: var(--ink-3);
  }

  .smart:focus-visible {
    outline: none;
  }

  .guess {
    display: grid;
    grid-template-columns: 8px 1fr;
    column-gap: 10px;
    min-height: 44px;
    margin: 0 0 16px;
    color: var(--ink-2);
    font-size: 15px;
    line-height: 1.4;
  }

  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-top: 0.5em;
    border-radius: 50%;
    background: var(--p1);
  }

  .dot.p2 {
    background: var(--p2);
  }

  .dot.both {
    background: var(--both);
  }

  .guess.empty .dot {
    visibility: hidden;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 10px;
  }

  .chips button {
    padding: 5px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    font-size: 14px;
  }

  .chips button[aria-pressed="true"] {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
  }

  .go {
    width: 100%;
    height: 50px;
    margin-top: 10px;
    border: 0;
    border-radius: 25px;
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
    font-size: 16px;
  }

  .go:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .more {
    display: block;
    min-height: 44px;
    margin: 6px auto 0;
    padding: 0 12px;
    border: 0;
    background: transparent;
    color: var(--ink-2);
    font-size: 15px;
    text-decoration: underline;
    text-decoration-color: var(--line);
    text-underline-offset: 3px;
  }
</style>
