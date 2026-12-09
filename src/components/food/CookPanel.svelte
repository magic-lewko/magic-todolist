<script lang="ts">
  import { swapKey, type Cooking } from "../../lib/food/cooking.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { swapAll, unswap } from "../../lib/food/edit.ts";
  import { DISH_KINDS } from "../../lib/food/menu.ts";
  import { randomDishes, type Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import CookingCard from "./CookingCard.svelte";

  let {
    store,
    planned,
    ahead,
    today,
    onplan,
  }: {
    store: FoodStore;
    planned: Planned;
    ahead: Cooking[];
    today: string;
    onplan: () => void;
  } = $props();

  const shuffled = $derived(
    ahead.some((cooking) => DISH_KINDS.some((kind) => swapKey(cooking.iso, kind) in store.s.swaps)),
  );

  function shuffleMenu(): void {
    const swaps: Record<string, string> = {};
    for (const kind of DISH_KINDS) {
      const picks = randomDishes(planned.menu[kind], ahead.length);
      ahead.forEach((cooking, i) => (swaps[swapKey(cooking.iso, kind)] = picks[i].id));
    }
    swapAll(store.s, swaps);
  }
</script>

{#if !ahead.length}
  <div class="fcard">
    <div class="inner empty">
      <p>{texts.menu.empty}</p>
      <div class="row-tools">
        <button type="button" class="pill" onclick={onplan}>{texts.menu.toPlan}</button>
      </div>
    </div>
  </div>
{:else}
  <div class="row-tools">
    <button type="button" class="pill" onclick={shuffleMenu}>{texts.menu.shuffle}</button>
    {#if shuffled}
      <button
        type="button"
        class="pill"
        onclick={() =>
          unswap(
            store.s,
            ahead.map((cooking) => cooking.iso),
          )}
      >
        {texts.menu.inOrder}
      </button>
    {/if}
  </div>
  {#each ahead as cooking, i (cooking.iso)}
    <CookingCard {store} {planned} {cooking} open={i === 0} {today} />
  {/each}
  <p class="note">{texts.menu.keeps}</p>
{/if}

<style>
  .empty {
    padding-top: 16px;
  }
</style>
