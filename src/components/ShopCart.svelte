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

<div class="sub-h">
  <h2>W koszyku</h2>
  <button type="button" class="act" onclick={onclear}>Wyczyść kupione</button>
</div>
<div class="card">
  <div class="basket">
    <p class="names">
      {open ? plural(items.length, "produkt", "produkty", "produktów") : names}
    </p>
    <button type="button" class="pill" aria-expanded={open} onclick={() => (open = !open)}>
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
</div>

<style>
  .sub-h {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 18px 4px 7px;
    color: var(--ink-2);
    font: 650 13.5px/1.3 var(--ui);
  }

  .sub-h h2 {
    margin: 0;
    font: inherit;
  }

  .act {
    margin: -6px 0;
    padding: 6px 0;
    border: 0;
    background: none;
    color: var(--ink-2);
    font: 600 13px var(--ui);
  }

  .card {
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
  }

  .basket {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 50px;
    padding: 8px 8px 8px 14px;
  }

  .names {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: var(--ink-2);
    font-size: 13.5px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .pill {
    flex: none;
    min-height: 36px;
    padding: 0 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--ink);
    font: 600 13px var(--ui);
  }

  .list {
    margin: 0;
    padding: 0;
    border-top: 1px solid var(--line);
    list-style: none;
  }
</style>
