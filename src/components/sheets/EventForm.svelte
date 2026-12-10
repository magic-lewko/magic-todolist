<script lang="ts">
  import { untrack } from "svelte";
  import { createEvent } from "../../lib/actions.ts";
  import { app } from "../../lib/app.svelte.ts";
  import { calendarWindow, inWindow } from "../../lib/calendar.ts";
  import { calendarView } from "../../lib/calendar-view.svelte.ts";
  import { today } from "../../lib/dates.ts";
  import {
    chosenDate,
    DAY_CHOICES,
    DEFAULT_END,
    DEFAULT_START,
    endAfter,
    ownerChoices,
    startDay,
    TIME_OPTIONS,
  } from "../../lib/event-form.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { hashFor } from "../../lib/tabs.ts";
  import { guessedFormDay, type EventStart } from "../../lib/guess-forms.ts";
  import type { Assignee, Snapshot } from "../../lib/types.ts";

  let {
    snapshot,
    initial,
    onDone,
  }: { snapshot: Snapshot; initial?: EventStart; onDone: () => void } = $props();

  const uid = $props.id();
  const now = today();
  const range = calendarWindow(now);
  const given = untrack(() => initial);
  const calendarDay = app.tab === "kalendarz" ? calendarView.day : null;
  const first = given?.date
    ? guessedFormDay(given.date, now, range)
    : startDay(calendarDay, now, range);

  let title = $state(given?.title ?? "");
  let who = $state<Assignee>(untrack(() => given?.who ?? snapshot.me));
  let choice = $state(first.choice);
  let otherDate = $state(first.other);
  let start = $state(given?.start ?? DEFAULT_START);
  let end = $state(given?.end ?? DEFAULT_END);
  let place = $state("");
  const times = $derived([...new Set([...TIME_OPTIONS, start, end])].sort());

  const owners = $derived(ownerChoices(snapshot.household, snapshot.me));
  const date = $derived(chosenDate({ choice, other: otherDate }, now));
  const badTime = $derived(end <= start);
  const ready = $derived(title.trim() !== "" && inWindow(date, range) && !badTime);

  function pickStart(value: string) {
    start = value;
    end = endAfter(value, end);
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!ready) return;
    const day = date;
    const values = { who, title: title.trim(), place: place.trim(), start, end };
    await perform(createEvent(rowId("e"), { ...values, date: day, endDate: day }, stamp()));
    calendarView.day = day;
    onDone();
    location.hash = hashFor("kalendarz");
  }
</script>

<form onsubmit={submit}>
  <label class="field">
    <span class="lbl">Nazwa wydarzenia</span>
    <input bind:value={title} placeholder="np. Siłownia" autocomplete="off" required />
  </label>
  <div class="field">
    <span class="lbl" id="{uid}-who">Dla kogo</span>
    <div class="seg" role="group" aria-labelledby="{uid}-who">
      {#each owners as owner (owner.who)}
        <button type="button" aria-pressed={who === owner.who} onclick={() => (who = owner.who)}>
          {owner.label}
        </button>
      {/each}
    </div>
  </div>
  <div class="field">
    <span class="lbl" id="{uid}-day">Dzień</span>
    <div class="seg" role="group" aria-labelledby="{uid}-day">
      {#each DAY_CHOICES as option (option.choice)}
        <button
          type="button"
          aria-pressed={choice === option.choice}
          onclick={() => (choice = option.choice)}
        >
          {option.label}
        </button>
      {/each}
    </div>
  </div>
  {#if choice === "other"}
    <label class="field">
      <span class="lbl">Data</span>
      <input type="date" bind:value={otherDate} min={range.first} max={range.last} />
    </label>
  {/if}
  <div class="two">
    <div class="field">
      <label class="lbl" for="{uid}-start">Od</label>
      <select
        id="{uid}-start"
        value={start}
        onchange={(event) => pickStart(event.currentTarget.value)}
      >
        {#each times as time (time)}<option value={time}>{time}</option>{/each}
      </select>
    </div>
    <div class="field">
      <label class="lbl" for="{uid}-end">Do</label>
      <select id="{uid}-end" bind:value={end}>
        {#each times as time (time)}<option value={time}>{time}</option>{/each}
      </select>
    </div>
  </div>
  {#if badTime}
    <p class="error" role="alert">Koniec musi być później niż początek.</p>
  {/if}
  <label class="field">
    <span class="lbl">Gdzie</span>
    <input bind:value={place} placeholder="np. Biuro, siłownia, u mamy" autocomplete="off" />
  </label>
  <button class="btn" type="submit" disabled={!ready}>Dodaj wydarzenie</button>
</form>

<style>
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 12px;
  }

  .two .field + .field {
    margin-top: 0;
  }

  .two + .field,
  .error + .field {
    margin-top: 12px;
  }
</style>
