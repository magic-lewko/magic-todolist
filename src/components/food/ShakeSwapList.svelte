<script lang="ts">
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { removeShakeSwap } from "../../lib/food/edit.ts";
  import { fill } from "../../lib/food/format.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { dayShort, memberName, shakeDayResult, shakeSwapText } from "../../lib/food/view.ts";

  let { store, cookings }: { store: FoodStore; cookings: Cooking[] } = $props();

  const t = texts.shakes.swap;
  const members = $derived(store.s.members);
  const days = $derived(cookings.flatMap((cooking) => cooking.shakeDays));
</script>

{#if days.length}
  <h3>{t.list}</h3>
  <ul class="rows" aria-label={t.list}>
    {#each days as day (`${day.day}:${day.member}`)}
      {@const person = members[day.member]}
      <li class="swapped">
        <p>
          <strong>{dayShort(day.day)}</strong>{members.length > 1
            ? `, ${memberName(person.name, day.member)}`
            : ""}
        </p>
        {#each day.swaps as swap (swap.meal)}
          {@const what = shakeSwapText(swap.meal, swap.shake.name)}
          <div class="what">
            <span>{what}</span>
            <button
              type="button"
              class="pill"
              aria-label={fill(t.undoLabel, { what })}
              onclick={() =>
                removeShakeSwap(store.s, {
                  day: day.day,
                  member: person.id,
                  meal: swap.meal,
                  shake: swap.shake.id,
                })}
            >
              {t.undo}
            </button>
          </div>
        {/each}
        <p class="note num">{shakeDayResult(day)}</p>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .swapped {
    display: grid;
    gap: 6px;
    padding: 10px 0;
    font-size: 14.5px;
  }

  .what {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
</style>
