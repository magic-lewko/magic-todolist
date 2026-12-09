<script lang="ts">
  import { createRow } from "../../lib/actions.ts";
  import type { Line } from "../../lib/food/amounts.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { addedMessage, productsToAdd } from "../../lib/food/to-shop.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { guessSection, newShopItem } from "../../lib/shop.ts";
  import type { Snapshot } from "../../lib/types.ts";

  let {
    lines,
    prefix,
    label,
    store,
    snapshot,
  }: { lines: Line[]; prefix: string; label: string; store: FoodStore; snapshot: Snapshot } =
    $props();

  let message = $state("");

  function add(): void {
    const ticked = new Set(
      lines.filter((line) => store.s.checked.includes(`${prefix}:${line.id}`)).map((l) => l.id),
    );
    const products = productsToAdd(lines, ticked, snapshot.shopping);
    message = products.length ? addedMessage(products.length) : texts.shop.nothing;
    const { sections } = snapshot.household;
    const changes = products.map((product) =>
      createRow(
        "shopping",
        rowId("s"),
        newShopItem(
          product.name,
          product.quantity,
          guessSection(product.name, sections),
          snapshot.me,
        ),
        stamp(),
      ),
    );
    if (changes.length) void perform(...changes);
  }
</script>

<div class="row-tools">
  <button type="button" class="pill strong" onclick={add}>{label}</button>
</div>
{#if message}<p class="note" role="status">{message}</p>{/if}
