<script lang="ts">
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { blocks, boxesOwned } from "../../lib/food/data/dishes.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { swapDish } from "../../lib/food/edit.ts";
  import { count, fill } from "../../lib/food/format.ts";
  import { DISH_KINDS } from "../../lib/food/menu.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { dateLabel, daysText, dishNames, memberName } from "../../lib/food/view.ts";
  import CookedDish from "./CookedDish.svelte";
  import MealRow from "./MealRow.svelte";
  import Recipe from "./Recipe.svelte";
  import WhoEats from "./WhoEats.svelte";

  let {
    store,
    planned,
    cooking,
    open,
    today,
  }: { store: FoodStore; planned: Planned; cooking: Cooking; open: boolean; today: string } =
    $props();

  const boxForms = blocks[1].forms;
  const breakfastRows = $derived(
    planned.own
      ? store.s.members.map((member, j) => ({
          key: member.id,
          label: fill(texts.menu.breakfastOf, { name: memberName(member.name, j) }),
          dish: cooking.breakfasts[j],
          list: planned.choices.breakfasts[j],
          member: member.id,
        }))
      : [
          {
            key: "all",
            label: texts.menu.breakfast,
            dish: cooking.breakfasts[0],
            list: planned.menu.breakfast,
            member: undefined,
          },
        ],
  );
</script>

<details class="fcard" name="cooking" {open}>
  <summary>
    <h2>{dateLabel(cooking.iso, today)}</h2>
    <span class="status num">
      {count(cooking.counts.box, boxForms)} · {fill(texts.menu.forDays, {
        days: count(cooking.days, texts.when.days),
      })}
    </span>
    <span class="status folds">{dishNames(cooking)}</span>
  </summary>
  <div class="inner">
    <ul class="rows">
      {#each DISH_KINDS as kind (kind)}
        {#if cooking.boxes[kind]}
          <CookedDish
            {store}
            {planned}
            {cooking}
            {kind}
            {boxForms}
            served={daysText(cooking.served[kind])}
          />
        {/if}
      {/each}
      {#each breakfastRows as row (row.key)}
        {#snippet steps()}
          <Recipe dish={row.dish} portions={1} top={texts.book.perBreakfast} />
        {/snippet}
        <MealRow
          kind="{row.label} · {texts.menu.make[row.dish.make]}"
          name={row.dish.name}
          current={row.dish.id}
          options={row.list}
          swapLabel={texts.menu.swapBreakfast}
          onswap={(id) => swapDish(store.s, cooking.iso, "breakfast", id, row.member)}
          how={row.dish.how}
          recipe={row.dish.steps ? steps : undefined}
        />
      {/each}
    </ul>
    <WhoEats {store} {planned} {cooking} />
    {#if cooking.counts.box > boxesOwned}
      <p class="note">{fill(texts.menu.tooMany, { owned: boxesOwned })}</p>
    {/if}
  </div>
</details>
