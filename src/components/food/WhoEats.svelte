<script lang="ts">
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { countsText, boxRange } from "../../lib/food/day.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { setBoxes } from "../../lib/food/edit.ts";
  import { fill } from "../../lib/food/format.ts";
  import { dayLine } from "../../lib/food/macros.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { memberName, shakeDayText } from "../../lib/food/view.ts";

  let { store, planned, cooking }: { store: FoodStore; planned: Planned; cooking: Cooking } =
    $props();

  const members = $derived(store.s.members);
  const boxCounts = Array.from(
    { length: boxRange[1] - boxRange[0] + 1 },
    (_, i) => boxRange[0] + i,
  );
</script>

<h3>{texts.menu.who}</h3>
<ul class="rows">
  {#each members as member, j (member.id)}
    {@const plan = cooking.plans[j]}
    <li class="person">
      <div class="text">
        {#if members.length > 1}<strong>{memberName(member.name, j)}</strong>{/if}
        <span>{countsText(plan.counts)}</span>
        <span class="note num">{dayLine(plan.macros)}</span>
        {#each cooking.shakeDays.filter((day) => day.member === j) as day (day.day)}
          <span class="shake-day">{shakeDayText(day)}</span>
        {/each}
      </div>
      <label class="mini">
        {texts.who.boxes}
        <select
          aria-label="{texts.who.boxes}: {memberName(member.name, j)}"
          value={member.boxes ?? 0}
          onchange={(event) => setBoxes(store.s, member.id, Number(event.currentTarget.value))}
        >
          <option value={0}>{fill(texts.who.auto, { n: planned.autoBoxes[j] })}</option>
          {#each boxCounts as n (n)}
            <option value={n}>{n}</option>
          {/each}
        </select>
      </label>
    </li>
  {/each}
</ul>

<style>
  .person {
    display: grid;
    gap: 8px;
    padding: 10px 0;
  }

  .text {
    display: grid;
    gap: 2px;
    font-size: 14.5px;
  }

  .shake-day {
    margin-top: 4px;
    padding: 6px 10px;
    border-radius: 10px;
    background: var(--surface-2);
    color: var(--ink-2);
    font-size: 13px;
  }
</style>
