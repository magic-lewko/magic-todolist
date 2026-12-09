<script lang="ts">
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { setShakeSwap } from "../../lib/food/edit.ts";
  import type { Meal } from "../../lib/food/model.ts";
  import { allShakes, swapDays } from "../../lib/food/shakes.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { dayShort, memberName } from "../../lib/food/view.ts";

  let { store, cookings, today }: { store: FoodStore; cookings: Cooking[]; today: string } =
    $props();

  const id = $props.id();
  const t = texts.shakes.swap;
  const meals: Meal[] = ["breakfast", "box"];
  const days = $derived(swapDays(cookings, today));
  const shakes = $derived(allShakes(store.s.shakes));
  const members = $derived(store.s.members);

  let day = $state("");
  let member = $state("");
  let meal = $state<Meal>("breakfast");
  let shake = $state("cocoaBanana");

  const pickedDay = $derived(days.includes(day) ? day : (days[0] ?? ""));
  const pickedMember = $derived(
    members.some((item) => item.id === member) ? member : (members[0]?.id ?? ""),
  );
  const pickedShake = $derived(
    shakes.some((item) => item.id === shake) ? shake : (shakes[0]?.id ?? ""),
  );

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (!pickedDay || !pickedMember || !pickedShake) return;
    setShakeSwap(store.s, { day: pickedDay, member: pickedMember, meal, shake: pickedShake });
  }
</script>

{#if !days.length}
  <p class="note">{t.none}</p>
{:else}
  <form class="swap" onsubmit={submit}>
    <div class="field">
      <label class="lbl" for="{id}-day">{t.day}</label>
      <select id="{id}-day" value={pickedDay} onchange={(e) => (day = e.currentTarget.value)}>
        {#each days as option (option)}
          <option value={option}>{dayShort(option)}</option>
        {/each}
      </select>
    </div>
    {#if members.length > 1}
      <div class="field">
        <label class="lbl" for="{id}-who">{t.person}</label>
        <select
          id="{id}-who"
          value={pickedMember}
          onchange={(e) => (member = e.currentTarget.value)}
        >
          {#each members as option, i (option.id)}
            <option value={option.id}>{memberName(option.name, i)}</option>
          {/each}
        </select>
      </div>
    {/if}
    <div class="field">
      <label class="lbl" for="{id}-meal">{t.meal}</label>
      <select id="{id}-meal" bind:value={meal}>
        {#each meals as option (option)}
          <option value={option}>{t.meals[option]}</option>
        {/each}
      </select>
    </div>
    <div class="field wide">
      <label class="lbl" for="{id}-shake">{t.shake}</label>
      <select id="{id}-shake" value={pickedShake} onchange={(e) => (shake = e.currentTarget.value)}>
        {#each shakes as option (option.id)}
          <option value={option.id}>{option.name}</option>
        {/each}
      </select>
    </div>
    <button type="submit" class="btn wide">{t.submit}</button>
  </form>
{/if}

<style>
  .swap {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .wide {
    grid-column: 1 / -1;
  }
</style>
