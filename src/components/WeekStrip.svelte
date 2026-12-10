<script lang="ts">
  import {
    canShiftWeek,
    dayDots,
    dayNumber,
    inWindow,
    shiftWeek,
    shortDay,
    weekDays,
    type DateWindow,
  } from "../lib/calendar.ts";
  import { longDate } from "../lib/dates.ts";
  import type { CalendarEvent, IsoDate, PersonId } from "../lib/types.ts";

  let {
    selected,
    today,
    range,
    events,
    me,
    onselect,
  }: {
    selected: IsoDate;
    today: IsoDate;
    range: DateWindow;
    events: CalendarEvent[];
    me: PersonId;
    onselect: (day: IsoDate) => void;
  } = $props();

  const days = $derived(weekDays(selected));
</script>

<div class="strip">
  <button
    type="button"
    class="arrow"
    aria-label="Poprzedni tydzień"
    disabled={!canShiftWeek(selected, -1, range)}
    onclick={() => onselect(shiftWeek(selected, -1, range))}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
  </button>
  <div class="week" role="group" aria-label="Dzień tygodnia">
    {#each days as day (day)}
      <button
        type="button"
        class="day"
        class:today={day === today}
        aria-pressed={day === selected}
        aria-label={longDate(day)}
        aria-current={day === today ? "date" : undefined}
        disabled={!inWindow(day, range)}
        onclick={() => onselect(day)}
      >
        <span class="dn">{shortDay(day)}</span>
        <span class="dd">{dayNumber(day)}</span>
        <span class="dots">
          {#each dayDots(events, day, me) as owner (owner)}<i class={owner}></i>{/each}
        </span>
      </button>
    {/each}
  </div>
  <button
    type="button"
    class="arrow"
    aria-label="Następny tydzień"
    disabled={!canShiftWeek(selected, 1, range)}
    onclick={() => onselect(shiftWeek(selected, 1, range))}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
  </button>
</div>

<style>
  .strip {
    display: grid;
    grid-template-columns: 26px 1fr 26px;
    align-items: center;
    gap: 2px;
    margin: 0 -8px 12px;
  }

  .arrow {
    display: grid;
    place-items: center;
    height: 58px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--ink-2);
  }

  .arrow:disabled {
    opacity: 0.25;
    cursor: default;
  }

  .arrow svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .week {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 3px;
  }

  .day {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 0;
    padding: 6.5px 0 5.5px;
    border: 1.5px solid transparent;
    border-radius: 14px;
    background: transparent;
    color: var(--ink);
  }

  .day:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .dn {
    color: var(--ink-3);
    font: 500 12px var(--ui);
  }

  .dd {
    font: 600 19px/1 var(--num);
  }

  .today .dn {
    color: var(--mark);
    font-weight: 700;
  }

  .today[aria-pressed="false"] {
    border-color: var(--mark);
  }

  .day[aria-pressed="true"] {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
  }

  .day[aria-pressed="true"] .dn {
    color: inherit;
    opacity: 0.75;
  }

  .today[aria-pressed="true"] .dn {
    opacity: 1;
  }

  .dots {
    display: flex;
    gap: 3px;
    height: 6px;
  }

  .dots i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }

  .dots .mine {
    background: var(--mine);
  }

  .dots .other {
    background: var(--other);
  }

  .dots .both {
    background: var(--both);
  }

  .day[aria-pressed="true"] .dots i {
    outline: 1px solid var(--on-accent);
  }
</style>
