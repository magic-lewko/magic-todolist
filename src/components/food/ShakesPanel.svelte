<script lang="ts">
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { shakeGroups } from "../../lib/food/data/shakes.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { removeShake, setBlockShake } from "../../lib/food/edit.ts";
  import { count, fill, type PluralForms } from "../../lib/food/format.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import { allShakes, shakeOf } from "../../lib/food/shakes.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import Fold from "./Fold.svelte";
  import OwnShakeForm from "./OwnShakeForm.svelte";
  import ShakeCard from "./ShakeCard.svelte";
  import ShakeSwapForm from "./ShakeSwapForm.svelte";
  import ShakeSwapList from "./ShakeSwapList.svelte";

  let {
    store,
    planned,
    cookings,
    today,
  }: { store: FoodStore; planned: Planned; cookings: Cooking[]; today: string } = $props();

  const blockId = $props.id();
  const shakes = $derived(allShakes(store.s.shakes));
  const block = $derived(shakeOf(store.s.blockShake, store.s.shakes));
  const swaps = $derived(
    cookings.flatMap((cooking) => cooking.shakeDays.flatMap((day) => day.swaps)).length,
  );

  function counted(n: number, words: { noneYet: string; count: PluralForms }): string {
    return n ? count(n, words.count) : words.noneYet;
  }

  function remove(id: string, name: string): void {
    if (window.confirm(fill(texts.shakes.own.ask, { name }))) removeShake(store.s, id);
  }
</script>

<p class="note">{texts.shakes.lead}</p>
<Fold title={texts.shakes.swap.title} status={counted(swaps, texts.shakes.swap)} open>
  <p class="note">{texts.shakes.swap.hint}</p>
  <ShakeSwapForm {store} {cookings} {today} />
  <ShakeSwapList {store} {cookings} />
</Fold>
<Fold title={texts.shakes.block.title} status={block.name}>
  <p class="note">{texts.shakes.block.hint}</p>
  <label class="field">
    <span class="lbl" id={blockId}>{texts.shakes.block.title}</span>
    <select
      aria-labelledby={blockId}
      value={block.id}
      onchange={(event) => setBlockShake(store.s, event.currentTarget.value)}
    >
      {#each shakes as shake (shake.id)}
        <option value={shake.id}>{shake.name}</option>
      {/each}
    </select>
  </label>
</Fold>
{#each shakeGroups as group (group.id)}
  {@const list = shakes.filter((shake) => shake.group === group.id)}
  {#if list.length}
    <h3 class="group">{group.name}</h3>
    {#each list as shake (shake.id)}
      <ShakeCard
        {shake}
        skip={planned.skip}
        onremove={group.id === "own" ? () => remove(shake.id, shake.name) : undefined}
      />
    {/each}
  {/if}
{/each}
<Fold title={texts.shakes.own.title} status={counted(store.s.shakes.length, texts.shakes.own)}>
  <OwnShakeForm {store} />
</Fold>

<style>
  .group {
    margin: 10px 4px 0;
  }
</style>
