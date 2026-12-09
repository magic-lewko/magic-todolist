<script lang="ts">
  import { recipeLines, useText } from "../../lib/food/amounts.ts";
  import type { FromBook } from "../../lib/food/data/dishes.ts";
  import type { FoodId, Per } from "../../lib/food/data/foods.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { fill } from "../../lib/food/format.ts";
  import { changesText } from "../../lib/food/view.ts";

  interface RecipeDish {
    per: Per;
    book?: FromBook;
    steps?: string[];
    swapped: [FoodId, FoodId][];
    dropped: FoodId[];
  }

  let { dish, portions, top = "" }: { dish: RecipeDish; portions: number; top?: string } = $props();

  const changes = $derived(changesText(dish));
</script>

{#if changes}<p class="warn">{changes}</p>{/if}
{#if dish.book?.page}<p class="note">{fill(texts.book.from, { page: dish.book.page })}</p>{/if}
{#if top}<p class="note">{top}</p>{/if}
<ul class="ingredients">
  {#each recipeLines(dish, portions) as line (line.id)}
    <li>
      <span>{line.food.short}</span>
      <span>{useText(line.food, line.grams)}</span>
    </li>
  {/each}
</ul>
{#if dish.steps}
  <ol class="steps">
    {#each dish.steps as step, k (k)}
      <li>{step}</li>
    {/each}
  </ol>
{/if}
{#if dish.book}
  {#each dish.book.notes as note, k (k)}
    <p class="note">{note}</p>
  {/each}
  <p class="note">{texts.book.steps}</p>
{/if}
