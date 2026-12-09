<script lang="ts">
  import { gramsText } from "../../lib/food/amounts.ts";
  import { foods, isFood, type FoodId } from "../../lib/food/data/foods.ts";
  import type { Shake } from "../../lib/food/data/shakes.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { fill, formatNumber } from "../../lib/food/format.ts";
  import { shakeMacros, skippedIn } from "../../lib/food/shakes.ts";

  let {
    shake,
    skip,
    onremove,
  }: { shake: Shake; skip: ReadonlySet<FoodId>; onremove?: () => void } = $props();

  const glass = $derived(shakeMacros(shake));
  const items = $derived(
    Object.entries(shake.per).filter((entry): entry is [FoodId, number] => isFood(entry[0])),
  );
  const skipped = $derived(skippedIn(shake, skip));
</script>

<details class="fcard">
  <summary>
    <h2>{shake.name}</h2>
    <span class="status num">
      {fill(texts.shakes.glass, {
        kcal: formatNumber(Math.round(glass.kcal)),
        protein: Math.round(glass.protein),
      })}
    </span>
  </summary>
  <div class="inner">
    <ul class="ingredients" aria-label={shake.name}>
      {#each items as [id, grams] (id)}
        <li><span>{foods[id].short}</span><span>{gramsText(grams)}</span></li>
      {/each}
    </ul>
    {#if shake.steps.length}
      <h3>{texts.shakes.steps}</h3>
      <ol class="steps">
        {#each shake.steps as step, k (k)}
          <li>{step}</li>
        {/each}
      </ol>
    {/if}
    {#if skipped.length}
      <p class="warn">
        {fill(texts.shakes.skipped, { foods: skipped.map((id) => foods[id].short).join(", ") })}
      </p>
    {/if}
    {#if onremove}
      <div class="row-tools">
        <button type="button" class="pill" onclick={onremove}>{texts.shakes.own.remove}</button>
      </div>
    {/if}
  </div>
</details>
