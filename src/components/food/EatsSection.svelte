<script lang="ts">
  import { foodGroups, foods, insteadOf, type FoodId } from "../../lib/food/data/foods.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { eatAll, toggleFood } from "../../lib/food/edit.ts";
  import { capital, fill, listText } from "../../lib/food/format.ts";
  import { gaps } from "../../lib/food/menu.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { foodName, memberName } from "../../lib/food/view.ts";
  import PersonPicker from "./PersonPicker.svelte";

  let { store, planned }: { store: FoodStore; planned: Planned } = $props();

  let eaterId = $state("");
  const members = $derived(store.s.members);
  const index = $derived(
    Math.max(
      0,
      members.findIndex((member) => member.id === eaterId),
    ),
  );
  const eater = $derived(members[index]);
  const eaterSkip = $derived(new Set(eater.skip));
  const many = $derived(members.length > 1);
  const nutrientGaps = $derived(gaps(planned.menu));
  const missing = $derived(nutrientGaps.filter((gap) => gap.level === "none"));
  const fewer = $derived(nutrientGaps.filter((gap) => gap.level === "fewer"));
  const hint = $derived(
    many ? fill(texts.foods.hintMany, { name: memberName(eater.name, index) }) : texts.foods.hint,
  );

  function othersSkipping(id: FoodId): string[] {
    return members
      .map((member, j) =>
        j !== index && member.skip.includes(id) ? memberName(member.name, j) : "",
      )
      .filter(Boolean);
  }

  function noteOf(id: FoodId): string {
    if (eaterSkip.has(id)) {
      const sub = insteadOf[id]?.find((other) => !planned.skip.has(other));
      return sub ? fill(texts.foods.instead, { food: foods[sub].short }) : texts.foods.none;
    }
    const others = othersSkipping(id);
    return others.length ? fill(texts.foods.notEats, { names: listText(others) }) : "";
  }
</script>

{#if many}
  <PersonPicker
    {members}
    current={eater.id}
    label={texts.foods.whose}
    onpick={(id) => (eaterId = id)}
  />
{/if}
<p class="note">{hint}</p>
{#each missing as gap (gap.nutrient.id)}
  <p class="warn">
    <strong>{fill(texts.foods.missing, { list: gap.nutrient.of })}</strong>
    {fill(texts.foods.missingFix, { foods: gap.nutrient.sources.map(foodName).join(", ") })}
  </p>
{/each}
{#if fewer.length}
  <p class="warn">
    {fill(texts.foods.fewer, { list: listText(fewer.map((gap) => gap.nutrient.of)) })}
  </p>
{/if}
{#if planned.menu.short.length}
  <p class="warn">{texts.foods.short}</p>
{/if}
{#each foodGroups as group (group.name)}
  <h3>{group.name}</h3>
  <ul class="chips" aria-label={group.name}>
    {#each group.foods as id (id)}
      {@const eat = !eaterSkip.has(id)}
      {@const note = noteOf(id)}
      <li>
        <label class="chip" class:off={!eat}>
          <input
            class="sr-only"
            type="checkbox"
            checked={eat}
            onchange={() => toggleFood(store.s, eater.id, id)}
          />
          <span class="chip-name">{capital(foodName(id))}</span>
          {#if note}<span class="chip-note">{note}</span>{/if}
        </label>
      </li>
    {/each}
  </ul>
{/each}
{#if eater.skip.length}
  <div class="row-tools">
    <button type="button" class="pill" onclick={() => eatAll(store.s, eater.id)}>
      {texts.foods.eatAll}
    </button>
  </div>
{/if}

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .chip {
    display: grid;
    min-height: 36px;
    align-content: center;
    padding: 6px 12px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--surface-2);
    color: var(--ink);
    cursor: pointer;
  }

  .chip:has(input:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .chip-name {
    font: 560 14px/1.25 var(--ui);
  }

  .chip-note {
    color: var(--ink-3);
    font-size: 12px;
    line-height: 1.3;
  }

  .chip.off {
    border-style: dashed;
    background: var(--surface);
  }

  .chip.off .chip-name {
    color: var(--ink-3);
    text-decoration: line-through;
  }
</style>
