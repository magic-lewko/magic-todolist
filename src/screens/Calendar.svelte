<script lang="ts">
  import EventRow from "../components/EventRow.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import Timeline from "../components/Timeline.svelte";
  import WeekStrip from "../components/WeekStrip.svelte";
  import {
    calendarWindow,
    chips,
    clampToWindow,
    dayEntries,
    eventMeta,
    monthTitle,
    visibleEvents,
    type Whose,
  } from "../lib/calendar.ts";
  import { calendarView } from "../lib/calendar-view.svelte.ts";
  import { longDate, today } from "../lib/dates.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const MINUTE = 60_000;
  const current = today();
  const range = calendarWindow(current);
  let now = $state(new Date());

  $effect(() => {
    let timer = setTimeout(tick, MINUTE - (Date.now() % MINUTE));
    function tick(): void {
      now = new Date();
      timer = setTimeout(tick, MINUTE - (now.getTime() % MINUTE));
    }
    return () => clearTimeout(timer);
  });

  const selected = $derived(clampToWindow(calendarView.day ?? current, range));
  const shown = $derived(visibleEvents(snapshot, calendarView.shown));
  const entries = $derived(dayEntries(shown, selected, snapshot.me));
  const chipList = $derived(chips(snapshot.household, snapshot.me));
  const second = $derived(snapshot.me === "p2");
  const hue = $derived<Record<Whose, string>>({
    mine: second ? "p2" : "p1",
    other: second ? "p1" : "p2",
    both: "both",
  });
</script>

<ScreenHeader sub={monthTitle(selected)} title="Kalendarz" {snapshot} />
<WeekStrip
  {selected}
  today={current}
  {range}
  events={shown}
  me={snapshot.me}
  onselect={(day) => (calendarView.day = day)}
/>
<div class="chips" role="group" aria-label="Pokaż wydarzenia">
  {#each chipList as chip (chip.whose)}
    <button
      type="button"
      class="chip {hue[chip.whose]}"
      aria-pressed={calendarView.shown[chip.whose]}
      onclick={() => (calendarView.shown[chip.whose] = !calendarView.shown[chip.whose])}
    >
      <i aria-hidden="true"></i>{chip.label}
    </button>
  {/each}
</div>
<h2 class="sec-h">{longDate(selected)}</h2>
<Timeline {snapshot} day={selected} {now} />
{#if !snapshot.calendarReady}
  <p class="empty warn" role="status">
    Kalendarz niedostępny. Wydarzenia pokażą się, gdy skrypt znów połączy się z kalendarzem „Dom”.
  </p>
{/if}
{#if entries.length > 0}
  <ul class="list" aria-label="Wydarzenia dnia">
    {#each entries as entry (entry.event.id)}
      <EventRow {entry} meta={eventMeta(entry.event, snapshot.household, snapshot.me)} />
    {/each}
  </ul>
{:else if snapshot.calendarReady}
  <p class="empty">Nic nie zaplanowane. Dodaj wydarzenie przyciskiem plus.</p>
{/if}

<style>
  .chips {
    display: flex;
    gap: 6px;
    margin: 0 -18px 4px;
    padding: 0 18px 4px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 34px;
    padding: 0 13px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-3);
    font: 600 13.5px var(--ui);
    white-space: nowrap;
  }

  .chip i {
    width: 9px;
    height: 9px;
    border: 1.5px solid var(--c);
    border-radius: 50%;
  }

  .chip[aria-pressed="true"] {
    border-color: transparent;
    background: var(--c-soft);
    color: var(--c-ink);
  }

  .chip[aria-pressed="true"] i {
    background: var(--c);
  }

  .p1 {
    --c: var(--p1);
    --c-soft: var(--p1-soft);
    --c-ink: var(--p1-ink);
  }

  .p2 {
    --c: var(--p2);
    --c-soft: var(--p2-soft);
    --c-ink: var(--p2-ink);
  }

  .both {
    --c: var(--both);
    --c-soft: var(--both-soft);
    --c-ink: var(--both-ink);
  }

  .sec-h {
    margin: 22px 0 0;
    color: var(--ink-3);
    font: 600 13px/1.5 var(--ui);
  }

  .list {
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
  }

  .empty {
    margin: 18px 0 0;
    color: var(--ink-3);
    font-size: 15px;
    line-height: 1.5;
  }

  .warn {
    color: var(--ink-2);
  }
</style>
