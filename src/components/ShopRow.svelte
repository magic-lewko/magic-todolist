<script lang="ts">
  import { personName } from "../lib/people.ts";
  import type { Household, ShopItem } from "../lib/types.ts";

  let {
    item,
    household,
    solo,
    ontoggle,
    onopen,
  }: {
    item: ShopItem;
    household: Household;
    solo: boolean;
    ontoggle: () => void;
    onopen: () => void;
  } = $props();

  const by = $derived(personName(household, item.addedBy));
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
  <button type="button" class="t" onclick={onopen}>
    <b>{item.name}</b>
    {#if item.quantity}<span class="q">{item.quantity}</span>{/if}
  </button>
  {#if !solo}
    <span
      class="dot {item.addedBy}"
      role="img"
      aria-label="Dodane przez: {by}"
      title="Dodane przez: {by}"
    ></span>
  {/if}
</li>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 50px;
    padding: 0 14px;
    border-top: 1px solid var(--line);
  }

  .row:first-child {
    border-top: 0;
  }

  .t {
    flex: 1;
    align-self: stretch;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 10px 0;
    border: 0;
    background: none;
    text-align: left;
  }

  .t b {
    flex: 1;
    min-width: 0;
    font-weight: 560;
    font-size: 15px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .done .t b {
    color: var(--ink-3);
    text-decoration: line-through;
  }

  .q {
    flex: 0 1 auto;
    max-width: 45%;
    color: var(--ink-3);
    font: 500 14px/1.3 var(--num);
    text-align: right;
  }

  .ck {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 2px solid var(--ink-3);
    border-radius: 50%;
    background: transparent;
    color: var(--surface);
  }

  .ck::after {
    content: "";
    position: absolute;
    inset: -10px;
  }

  .ck[aria-checked="true"] {
    background: var(--ink-3);
  }

  .ck svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--both);
  }

  .dot.p1 {
    background: var(--p1);
  }

  .dot.p2 {
    background: var(--p2);
  }
</style>
