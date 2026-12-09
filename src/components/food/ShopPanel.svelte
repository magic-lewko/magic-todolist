<script lang="ts">
  import { shopping, totalNeed } from "../../lib/food/amounts.ts";
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import type { Snapshot } from "../../lib/types.ts";
  import ShopCard from "./ShopCard.svelte";

  let {
    store,
    cookings,
    ahead,
    snapshot,
    today,
    onplan,
  }: {
    store: FoodStore;
    cookings: Cooking[];
    ahead: Cooking[];
    snapshot: Snapshot;
    today: string;
    onplan: () => void;
  } = $props();

  const pantry = $derived(shopping(totalNeed(cookings), "pantry"));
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
{/if}
{#each ahead as cooking, i (cooking.iso)}
  <ShopCard {store} {cooking} pantry={i === 0 ? pantry : []} open={i === 0} {snapshot} {today} />
{/each}

<style>
  .empty {
    padding-top: 16px;
  }
</style>
