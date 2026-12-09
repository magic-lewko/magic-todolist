<script lang="ts">
  import { texts } from "../../lib/food/data/texts.ts";
  import { foods, type FoodId } from "../../lib/food/data/foods.ts";
  import { fill } from "../../lib/food/format.ts";

  let {
    dish,
    base,
    options,
    onpick,
  }: { dish: string; base: FoodId; options: FoodId[]; onpick: (base: FoodId) => void } = $props();

  const choices = $derived(options.includes(base) ? options : [base, ...options]);
</script>

<label class="mini">
  {texts.dishes.base}
  <select
    aria-label={fill(texts.dishes.baseOf, { dish })}
    value={base}
    onchange={(event) => onpick(event.currentTarget.value as FoodId)}
  >
    {#each choices as option (option)}
      <option value={option}>{foods[option].short}</option>
    {/each}
  </select>
</label>
