<script lang="ts">
  import { foodGroups, type FoodId } from "../../lib/food/data/foods.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { saveShake } from "../../lib/food/edit.ts";
  import { capital, fill, formatNumber } from "../../lib/food/format.ts";
  import { newId } from "../../lib/food/saved-read.ts";
  import { perFromRows, shakeMacros } from "../../lib/food/shakes.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { foodName } from "../../lib/food/view.ts";

  let { store }: { store: FoodStore } = $props();

  const t = texts.shakes.own;
  const id = $props.id();
  const starter = () => [
    { key: newId(), food: "milk" as FoodId, grams: 250 },
    { key: newId(), food: "banana" as FoodId, grams: 120 },
  ];

  let name = $state("");
  let rows = $state(starter());
  let message = $state("");

  const per = $derived(perFromRows(rows));
  const glass = $derived(shakeMacros({ per }));

  function save(event: SubmitEvent): void {
    event.preventDefault();
    const title = name.trim();
    if (!title || !Object.keys(per).length) {
      message = t.empty;
      return;
    }
    saveShake(store.s, { id: newId(), name: title, per });
    message = fill(t.saved, { name: title });
    name = "";
    rows = starter();
  }
</script>

<p class="note">{t.hint}</p>
<form class="own" onsubmit={save}>
  <label class="field">
    <span class="lbl">{t.name}</span>
    <input type="text" autocomplete="off" placeholder={t.namePlaceholder} bind:value={name} />
  </label>
  {#each rows as row, i (row.key)}
    <div class="item">
      <select aria-label="{t.food} {i + 1}" bind:value={row.food}>
        {#each foodGroups as group (group.name)}
          <optgroup label={group.name}>
            {#each group.foods as food (food)}
              <option value={food}>{capital(foodName(food))}</option>
            {/each}
          </optgroup>
        {/each}
      </select>
      <input
        class="num"
        type="number"
        inputmode="numeric"
        min="1"
        max="2000"
        aria-label="{t.grams} {i + 1}"
        bind:value={row.grams}
      />
      <button
        type="button"
        class="remove"
        aria-label={fill(t.removeFood, { food: foodName(row.food) })}
        onclick={() => (rows = rows.filter((item) => item.key !== row.key))}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
    </div>
  {/each}
  <div class="row-tools">
    <button
      type="button"
      class="pill"
      onclick={() => (rows = [...rows, { key: newId(), food: "kefir", grams: 100 }])}
    >
      {t.add}
    </button>
  </div>
  <p class="note num">
    {fill(texts.shakes.glass, {
      kcal: formatNumber(Math.round(glass.kcal)),
      protein: Math.round(glass.protein),
    })}
  </p>
  <button type="submit" class="btn" aria-describedby="{id}-msg">{t.save}</button>
  <p class="note" id="{id}-msg" role="status">{message}</p>
</form>

<style>
  .own {
    display: grid;
    gap: 10px;
  }

  .item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 84px 40px;
    gap: 6px;
  }
</style>
