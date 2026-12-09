<script lang="ts">
  import { bookKinds, type BookDishes } from "../../lib/food/book.ts";
  import { bases, salads, warmDishes } from "../../lib/food/data/dishes.ts";
  import { isFood, type FoodId } from "../../lib/food/data/foods.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { keepOnly, setBase, showAllDishes, toggleDish } from "../../lib/food/edit.ts";
  import { fill } from "../../lib/food/format.ts";
  import { ALL_KINDS, kindKey, type Kind } from "../../lib/food/menu.ts";
  import { bookList } from "../../lib/food/plan-status.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import DishRow from "./DishRow.svelte";
  import PersonPicker from "./PersonPicker.svelte";

  let { store, planned, book }: { store: FoodStore; planned: Planned; book: BookDishes } = $props();

  let dishKind = $state<Kind>("warm");
  let eaterId = $state("");
  const members = $derived(store.s.members);
  const index = $derived(
    Math.max(
      0,
      members.findIndex((member) => member.id === eaterId),
    ),
  );
  const eater = $derived(members[index]);
  const ownList = $derived(dishKind === "breakfast" && planned.own);
  const listed = $derived(
    ownList
      ? { ...planned.ownBreakfasts[index], hidden: eater.hidden, member: eater.id }
      : {
          all: planned.menu.all[dishKind],
          list: planned.menu[dishKind],
          short: planned.menu.short.includes(dishKind),
          hidden: store.s.hidden,
          member: undefined,
        },
  );
  const baseOptions = $derived(
    Object.keys(bases)
      .filter(isFood)
      .filter((id) => !planned.skip.has(id)),
  );
  const anyHidden = $derived(
    store.s.hidden.length > 0 || members.some((member) => member.hidden.length > 0),
  );

  function shownCount(kind: Kind): number {
    return kind === "breakfast" && planned.own
      ? planned.ownBreakfasts[index].list.length
      : planned.menu[kind].length;
  }

  function ownBase(kind: Kind, id: string): FoodId | undefined {
    if (kind === "breakfast") return undefined;
    return (kind === "warm" ? warmDishes : salads).find((dish) => dish.id === id)?.base;
  }

  function onlyBook(): void {
    const keys = bookKinds.flatMap((kind) => book[kind].map((dish) => kindKey(kind, dish.id)));
    const all = ALL_KINDS.flatMap((kind) =>
      planned.menu.all[kind].map((dish) => kindKey(kind, dish.id)),
    );
    keepOnly(store.s, keys, all);
  }
</script>

<p class="note">{texts.dishes.hint}</p>
{#if store.recipes.length}
  <p class="note">{fill(texts.book.has, { list: bookList(book) })}</p>
  <div class="row-tools">
    <button type="button" class="pill" onclick={onlyBook}>{texts.book.only}</button>
  </div>
{/if}
<div class="seg" role="group" aria-label={texts.dishes.title}>
  {#each ALL_KINDS as kind (kind)}
    <button type="button" aria-pressed={dishKind === kind} onclick={() => (dishKind = kind)}>
      {texts.dishes.kinds[kind]} <span class="num">{shownCount(kind)}</span>
    </button>
  {/each}
</div>
{#if dishKind === "breakfast" && members.length > 1}
  <label class="check">
    <input
      type="checkbox"
      checked={store.s.own}
      onchange={(event) => (store.s.own = event.currentTarget.checked)}
    />
    {texts.dishes.own}
  </label>
  {#if planned.own}
    <PersonPicker
      {members}
      current={eater.id}
      label={texts.foods.whose}
      onpick={(id) => (eaterId = id)}
    />
  {/if}
{/if}
<ul class="rows" aria-label={texts.dishes.kinds[dishKind]}>
  {#each listed.all as dish (dish.id)}
    {@const key = kindKey(dishKind, dish.id)}
    {@const on = !listed.hidden.includes(key)}
    {@const out = !dish.fits && !listed.short}
    <DishRow
      {dish}
      {on}
      {out}
      last={on && !out && listed.list.length < 2}
      baseOptions={dishKind === "breakfast" ? null : baseOptions}
      ontoggle={() => toggleDish(store.s, key, listed.member)}
      onbase={(base) => setBase(store.s, key, base, ownBase(dishKind, dish.id))}
    />
  {/each}
</ul>
{#if anyHidden}
  <div class="row-tools">
    <button type="button" class="pill" onclick={() => showAllDishes(store.s)}>
      {texts.dishes.showAll}
    </button>
  </div>
{/if}
