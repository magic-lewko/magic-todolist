<script lang="ts">
  import { shopping, type Line } from "../../lib/food/amounts.ts";
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { clearChecks, toggleCheck } from "../../lib/food/edit.ts";
  import { fill } from "../../lib/food/format.ts";
  import { PLAN_LIST } from "../../lib/food/model.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { dateLabel, dishNames } from "../../lib/food/view.ts";
  import type { Snapshot } from "../../lib/types.ts";
  import CheckList from "./CheckList.svelte";
  import ToShopButton from "./ToShopButton.svelte";

  let {
    store,
    cooking,
    pantry,
    open,
    snapshot,
    today,
  }: {
    store: FoodStore;
    cooking: Cooking;
    pantry: Line[];
    open: boolean;
    snapshot: Snapshot;
    today: string;
  } = $props();

  const fresh = $derived(shopping(cooking.need, "fresh"));
  const checked = $derived(new Set(store.s.checked));
  const keys = $derived([
    ...fresh.map((line) => `${cooking.iso}:${line.id}`),
    ...pantry.map((line) => `${PLAN_LIST}:${line.id}`),
  ]);
  const done = $derived(keys.filter((key) => checked.has(key)).length);
</script>

<details class="fcard" name="shop" {open}>
  <summary>
    <h2>{dateLabel(cooking.iso, today)}</h2>
    <span class="status num">{fill(texts.shop.status, { done, all: keys.length })}</span>
    <span class="status folds">{dishNames(cooking)}</span>
  </summary>
  <div class="inner">
    <h3>{texts.shop.fresh}</h3>
    <CheckList
      lines={fresh}
      label={texts.shop.fresh}
      ticked={(line) => checked.has(`${cooking.iso}:${line.id}`)}
      ontoggle={(line) => toggleCheck(store.s, `${cooking.iso}:${line.id}`)}
    />
    <ToShopButton
      lines={fresh}
      prefix={cooking.iso}
      label={texts.shop.toShopFresh}
      {store}
      {snapshot}
    />
    {#if pantry.length}
      <h3>{texts.shop.once}</h3>
      <CheckList
        lines={pantry}
        label={texts.shop.once}
        ticked={(line) => checked.has(`${PLAN_LIST}:${line.id}`)}
        ontoggle={(line) => toggleCheck(store.s, `${PLAN_LIST}:${line.id}`)}
      />
      <ToShopButton
        lines={pantry}
        prefix={PLAN_LIST}
        label={texts.shop.toShopOnce}
        {store}
        {snapshot}
      />
    {/if}
    {#if done}
      <div class="row-tools">
        <button type="button" class="pill" onclick={() => clearChecks(store.s, keys)}>
          {texts.shop.clear}
        </button>
      </div>
    {/if}
  </div>
</details>
