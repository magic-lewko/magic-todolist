<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ShopItem } from "../lib/types.ts";

  let {
    items,
    row,
    onclear,
  }: { items: ShopItem[]; row: Snippet<[ShopItem]>; onclear: () => void } = $props();

  let open = $state(false);
</script>

<div class="cart">
  <button type="button" class="toggle" aria-expanded={open} onclick={() => (open = !open)}>
    W koszyku ({items.length})
    <svg class="chev" class:down={open} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  </button>
  <button type="button" class="text-btn" onclick={onclear}>Wyczyść kupione</button>
</div>
{#if open}
  <ul class="list" aria-label="W koszyku">
    {#each items as item (item.id)}
      {@render row(item)}
    {/each}
  </ul>
{/if}

<style>
  .cart {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 26px;
    padding-top: 4px;
    border-top: 1px solid var(--line);
  }

  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink-2);
    font: 600 15px var(--ui);
  }

  .chev.down {
    transform: rotate(90deg);
  }
</style>
