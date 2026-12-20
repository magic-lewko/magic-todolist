<script lang="ts">
  import type { ShopItem } from "../lib/types.ts";

  let {
    item,
    ontoggle,
    onopen,
  }: {
    item: ShopItem;
    ontoggle: () => void;
    onopen: () => void;
  } = $props();
</script>

<li class="row" class:done={item.bought}>
  <button
    type="button"
    class="ck"
    role="checkbox"
    aria-checked={item.bought}
    aria-label={item.name}
    onclick={ontoggle}
  >
    {#if item.bought}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    {/if}
  </button>
  <button type="button" class="open" onclick={onopen}>{item.name}</button>
  <span class="meta">{item.quantity}</span>
</li>
