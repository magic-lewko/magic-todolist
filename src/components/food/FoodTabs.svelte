<script lang="ts">
  import { texts } from "../../lib/food/data/texts.ts";
  import { FOOD_TABS, type FoodTab } from "../../lib/food/model.ts";

  let { current, onselect }: { current: FoodTab; onselect: (tab: FoodTab) => void } = $props();
</script>

<div class="food-tabs" role="group" aria-label={texts.tabs.label}>
  {#each FOOD_TABS as tab (tab)}
    <button type="button" aria-pressed={current === tab} onclick={() => onselect(tab)}>
      {texts.tabs[tab]}
    </button>
  {/each}
</div>
