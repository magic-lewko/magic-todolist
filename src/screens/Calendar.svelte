<script lang="ts">
  import EventRow from "../components/EventRow.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import WeekStrip from "../components/WeekStrip.svelte";
  import {
    calendarWindow,
    chips,
    clampToWindow,
    dayEntries,
    eventMeta,
    monthTitle,
    visibleEvents,
  } from "../lib/calendar.ts";
  import { calendarView } from "../lib/calendar-view.svelte.ts";
  import { longDate, today } from "../lib/dates.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const now = today();
  const range = calendarWindow(now);
  const selected = $derived(clampToWindow(calendarView.day ?? now, range));
  const shown = $derived(visibleEvents(snapshot, calendarView.shown));
  const entries = $derived(dayEntries(shown, selected, snapshot.me));
  const chipList = $derived(chips(snapshot.household, snapshot.me));
</script>

<ScreenHeader sub={monthTitle(selected)} title="Kalendarz" {snapshot} />
<WeekStrip
  {selected}
  today={now}
  {range}
  events={shown}
  me={snapshot.me}
  onselect={(day) => (calendarView.day = day)}
/>
<div class="chips" role="group" aria-label="Pokaż wydarzenia">
  {#each chipList as chip (chip.whose)}
    <button
      type="button"
      class="chip"
      aria-pressed={calendarView.shown[chip.whose]}
      onclick={() => (calendarView.shown[chip.whose] = !calendarView.shown[chip.whose])}
    >
      <i class={chip.whose} aria-hidden="true"></i>{chip.label}
    </button>
  {/each}
</div>
<h2 class="sec-h">{longDate(selected)}</h2>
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
<p class="hint">Miejsce z wydarzenia pokazuje się w statusie „Teraz” na ekranie Dziś.</p>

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
    gap: 6px;
    padding: 6px 13px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: #fff;
    font-size: 13.5px;
    white-space: nowrap;
  }

  .chip[aria-pressed="true"] {
    border-color: var(--ink);
    background: var(--ink);
    color: #fff;
  }

  .chip i {
    width: 9px;
    height: 9px;
    border-radius: 3px;
  }

  .chip[aria-pressed="false"] i {
    opacity: 0.35;
  }

  .chip .mine {
    background: var(--mine);
  }

  .chip .other {
    background: var(--other);
  }

  .chip .both {
    background: var(--home);
  }

  .sec-h {
    margin: 22px 0 9px;
    font: 600 17px/1.2 var(--num);
  }

  .list {
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--line-2);
    border-radius: 16px;
    background: #fff;
    list-style: none;
  }

  .empty {
    margin: 0;
    padding: 16px;
    border: 1px dashed var(--line);
    border-radius: 16px;
    background: #fff;
    color: var(--ink-3);
    font-size: 14px;
  }

  .warn {
    margin-bottom: 10px;
    border-color: var(--saffron);
    background: var(--saffron-soft);
    color: var(--saffron-ink);
  }

  .hint {
    margin: 12px 4px 0;
    color: var(--ink-3);
    font-size: 12.5px;
  }
</style>
