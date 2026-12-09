<script lang="ts">
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { salads, warmDishes } from "../../lib/food/data/dishes.ts";
  import { bases } from "../../lib/food/data/dishes.ts";
  import { isFood } from "../../lib/food/data/foods.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { setBase, swapDish } from "../../lib/food/edit.ts";
  import { count, type PluralForms } from "../../lib/food/format.ts";
  import { kindKey, type DishKind } from "../../lib/food/menu.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import BasePick from "./BasePick.svelte";
  import MealRow from "./MealRow.svelte";
  import Recipe from "./Recipe.svelte";

  let {
    store,
    planned,
    cooking,
    kind,
    boxForms,
    served,
  }: {
    store: FoodStore;
    planned: Planned;
    cooking: Cooking;
    kind: DishKind;
    boxForms: PluralForms;
    served: string;
  } = $props();

  const dish = $derived(cooking[kind]);
  const boxes = $derived(cooking.boxes[kind]);
  const options = $derived(
    Object.keys(bases)
      .filter(isFood)
      .filter((id) => !planned.skip.has(id)),
  );
  const own = $derived((kind === "warm" ? warmDishes : salads).find((d) => d.id === dish.id)?.base);
</script>

{#snippet recipe()}
  {#if dish.base}
    <BasePick
      dish={dish.name}
      base={dish.base}
      {options}
      onpick={(base) => setBase(store.s, kindKey(kind, dish.id), base, own)}
    />
  {/if}
  <Recipe {dish} portions={boxes} />
{/snippet}

<MealRow
  kind="{texts.menu[kind]} · {count(boxes, boxForms)} · {served}"
  name={dish.name}
  current={dish.id}
  options={planned.menu[kind]}
  swapLabel={texts.menu.swap}
  onswap={(id) => swapDish(store.s, cooking.iso, kind, id)}
  {recipe}
/>
