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
    class="check"
    role="checkbox"
    aria-checked={item.bought}
    aria-label={item.name}
    onclick={ontoggle}
  >
    {#if item.bought}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    {/if}
  </button>
  <button type="button" class="t" onclick={onopen}>
    <span class="name">{item.name}</span>
    {#if item.quantity}<small>{item.quantity}</small>{/if}
  </button>
</li>

<style>
  .row {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 14px;
    align-items: start;
    padding: 8px 0;
  }

  .check {
    position: relative;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    padding: 0;
    border: 2px solid var(--ink-3);
    border-radius: 50%;
    background: transparent;
    color: var(--surface);
  }

  .check::after {
    content: "";
    position: absolute;
    inset: -11px;
  }

  .done .check {
    background: var(--ink-3);
  }

  .check svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .t {
    display: block;
    min-width: 0;
    margin: -8px 0;
    padding: 8px 0;
    border: 0;
    background: none;
    text-align: left;
  }

  .name {
    display: block;
    font-size: 16px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .done .name {
    color: var(--ink-3);
    text-decoration: line-through;
  }

  small {
    display: block;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }
</style>
