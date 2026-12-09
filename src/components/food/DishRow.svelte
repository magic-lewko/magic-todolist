<script lang="ts">
  import type { FromBook } from "../../lib/food/data/dishes.ts";
  import { foods, type FoodId } from "../../lib/food/data/foods.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { fill } from "../../lib/food/format.ts";
  import BasePick from "./BasePick.svelte";

  interface ListedDish {
    id: string;
    name: string;
    dropped: FoodId[];
    base?: FoodId;
    book?: FromBook;
  }

  let {
    dish,
    on,
    out,
    last,
    baseOptions,
    ontoggle,
    onbase,
  }: {
    dish: ListedDish;
    on: boolean;
    out: boolean;
    last: boolean;
    baseOptions: FoodId[] | null;
    ontoggle: () => void;
    onbase: (base: FoodId) => void;
  } = $props();
</script>

<li class="dish" class:off={!on || out}>
  <label class="check">
    <input type="checkbox" checked={on && !out} disabled={out || last} onchange={ontoggle} />
    <span class="text">
      <span class="name">{dish.name}</span>
      {#if out}
        <span class="out">
          {fill(texts.dishes.out, { foods: dish.dropped.map((id) => foods[id].short).join(", ") })}
        </span>
      {:else if dish.book?.page}
        <span class="page num">{fill(texts.book.page, { page: dish.book.page })}</span>
      {/if}
    </span>
  </label>
  {#if baseOptions && dish.base && on && !out}
    <div class="base">
      <BasePick dish={dish.name} base={dish.base} options={baseOptions} onpick={onbase} />
    </div>
  {/if}
</li>

<style>
  .dish {
    display: grid;
    gap: 6px;
    padding: 10px 0;
  }

  .check {
    align-items: flex-start;
  }

  .text {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-size: 14.5px;
    line-height: 1.35;
  }

  .off .name {
    color: var(--ink-3);
  }

  .out {
    color: var(--danger);
    font-size: 12.5px;
  }

  .page {
    color: var(--ink-3);
    font-size: 12.5px;
  }

  .base {
    padding-left: 30px;
  }
</style>
