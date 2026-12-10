<script lang="ts">
  import type { Snippet } from "svelte";
  import { plural } from "../lib/text.ts";
  import type { ShopItem } from "../lib/types.ts";

  let {
    items,
    row,
    onclear,
  }: { items: ShopItem[]; row: Snippet<[ShopItem]>; onclear: () => void } = $props();

  let open = $state(false);

  const names = $derived(items.map((item) => item.name).join(", "));
</script>

<div class="head">
  <h2>W koszyku</h2>
  <button type="button" class="act" onclick={onclear}>Wyczyść kupione</button>
</div>
<div class="basket">
  <p class="names">
    {open ? plural(items.length, "produkt", "produkty", "produktów") : names}
  </p>
  <button type="button" class="act" aria-expanded={open} onclick={() => (open = !open)}>
    {open ? "Ukryj" : "Pokaż"}
  </button>
</div>
{#if open}
  <ul class="list" aria-label="W koszyku">
    {#each items as item (item.id)}
      {@render row(item)}
    {/each}
  </ul>
{/if}

<style>
  .head,
  .basket {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .head {
    margin: 22px 0 0;
  }

  h2 {
    margin: 0;
    color: var(--ink-3);
    font: 600 13px/1.5 var(--ui);
  }

  .act {
    flex: none;
    margin: -10px 0;
    padding: 10px 0;
    border: 0;
    background: none;
    color: var(--ink-2);
    font: 600 13px var(--ui);
    text-decoration: underline;
    text-decoration-color: var(--line);
    text-underline-offset: 3px;
  }

  .basket {
    padding: 8px 0;
  }

  .names {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: var(--ink-3);
    font-size: 15px;
    line-height: 1.5;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
