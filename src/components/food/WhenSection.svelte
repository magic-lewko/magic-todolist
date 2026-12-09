<script lang="ts">
  import { blocks } from "../../lib/food/data/dishes.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { planWeeks } from "../../lib/food/calendar.ts";
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { setDays, setStart, toggleDay } from "../../lib/food/edit.ts";
  import { count } from "../../lib/food/format.ts";
  import { cookingDaysFrom } from "../../lib/food/plan-dates.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { dateLabel } from "../../lib/food/view.ts";

  let { store, cookings, today }: { store: FoodStore; cookings: Cooking[]; today: string } =
    $props();

  const startId = $props.id();
  const s = $derived(store.s);
  const starts = $derived.by(() => {
    const list = cookingDaysFrom(today, 8);
    return list.includes(s.start) ? list : [s.start, ...list];
  });
  const weeks = $derived(
    planWeeks(s.start, s.length, new Set(s.off), new Set(cookings.map((c) => c.iso)), today),
  );
  const future = $derived(weeks.filter((day) => day.inPlan && !day.past));
  const eatDays = $derived(weeks.filter((day) => day.inPlan && day.eat).length);
  const boxTotal = $derived(cookings.reduce((sum, c) => sum + c.counts.box, 0));
  const boxForms = blocks[1].forms;

  function workdays(): void {
    setDays(
      s,
      future.filter((day) => !day.weekend).map((day) => day.iso),
      true,
    );
    setDays(
      s,
      future.filter((day) => day.weekend).map((day) => day.iso),
      false,
    );
  }
</script>

<div class="when">
  <div class="field">
    <label class="lbl" for={startId}>{texts.when.start}</label>
    <select
      id={startId}
      value={s.start}
      onchange={(event) => setStart(s, event.currentTarget.value)}
    >
      {#each starts as iso (iso)}
        <option value={iso}>{dateLabel(iso, today)}</option>
      {/each}
    </select>
  </div>
  <div class="field">
    <span class="lbl" id="{startId}-length">{texts.when.length}</span>
    <div class="seg" role="group" aria-labelledby="{startId}-length">
      {#each texts.when.lengths as n (n)}
        <button type="button" aria-pressed={s.length === n} onclick={() => (s.length = n)}>
          {count(n, texts.when.days)}
        </button>
      {/each}
    </div>
  </div>
</div>
<div class="cal" role="group" aria-label={texts.when.title}>
  {#each texts.when.weekdays as weekday (weekday)}
    <span class="wd" aria-hidden="true">{weekday}</span>
  {/each}
  {#each weeks as day (day.iso)}
    {#if day.inPlan}
      <button
        type="button"
        class="cell num"
        class:cook={day.cook}
        class:today={day.iso === today}
        aria-pressed={!day.past && day.eat}
        aria-label={day.cook ? `${day.label}, ${texts.when.cooking}` : day.label}
        disabled={day.past}
        onclick={() => toggleDay(s, day.iso)}
      >
        {#if day.month}<span class="mon">{day.month}</span>{/if}{day.n}
      </button>
    {:else}
      <span class="cell outside num" aria-hidden="true">
        {#if day.month}<span class="mon">{day.month}</span>{/if}{day.n}
      </span>
    {/if}
  {/each}
</div>
<p class="note">
  <span class="cook-dot" aria-hidden="true"></span>
  {texts.when.cooking}. {texts.when.hint}
</p>
<div class="row-tools">
  <button
    type="button"
    class="pill"
    onclick={() =>
      setDays(
        s,
        future.map((day) => day.iso),
        true,
      )}
  >
    {texts.when.all}
  </button>
  <button type="button" class="pill" onclick={workdays}>{texts.when.workdays}</button>
</div>
<p class="sum num">
  {count(eatDays, texts.when.days)} · {count(cookings.length, texts.when.cookings)} · {count(
    boxTotal,
    boxForms,
  )}
</p>

<style>
  .when {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
    gap: 10px;
  }

  .cal {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }

  .wd {
    color: var(--ink-3);
    font-size: 11.5px;
    text-align: center;
  }

  .cell {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--surface);
    color: var(--ink-2);
    font-size: 14px;
  }

  .cell[aria-pressed="true"] {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
  }

  .cell:disabled {
    opacity: 0.4;
  }

  .cell.outside {
    border-color: transparent;
    background: transparent;
    color: var(--ink-3);
    opacity: 0.45;
  }

  .cell.today {
    outline: 2px solid var(--mine);
    outline-offset: 1px;
  }

  .cell.cook::after,
  .cook-dot {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--warn);
  }

  .cell.cook::after {
    position: absolute;
    bottom: 4px;
  }

  .cook-dot {
    display: inline-block;
    vertical-align: middle;
  }

  .mon {
    position: absolute;
    top: 2px;
    font-size: 9.5px;
    line-height: 1;
  }

  .sum {
    color: var(--ink-2);
    font-size: 13.5px;
  }
</style>
