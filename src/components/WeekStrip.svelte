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
    height: 56px;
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
    gap: 3px;
    min-width: 0;
    padding: 8px 0 7px;
    border: 0;
    border-radius: 14px;
    background: transparent;
  }

  .day:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .dn {
    color: var(--ink-3);
    font-size: 12px;
  }

  .dd {
    font: 600 19px/1 var(--num);
  }

  .today .dd {
    color: var(--saffron-ink);
  }

  .day[aria-pressed="true"] {
    background: var(--ink);
    color: #fff;
  }

  .day[aria-pressed="true"] .dn {
    color: rgb(255 255 255 / 0.75);
  }

  .day[aria-pressed="true"] .dd {
    color: #fff;
  }

  .today[aria-pressed="false"] {
    box-shadow: inset 0 0 0 1.5px var(--saffron);
  }

  .dots {
    display: flex;
    gap: 3px;
    height: 5px;
  }

  .dots i {
    width: 5px;
    height: 5px;
    border-radius: 50%;
  }

  .dots .mine {
    background: var(--mine);
  }

  .dots .other {
    background: var(--other);
  }

  .dots .both {
    background: var(--home);
  }

  .day[aria-pressed="true"] .dots i {
    box-shadow: 0 0 0 1px #fff;
  }
</style>
