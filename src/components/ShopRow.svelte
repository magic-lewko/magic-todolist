<script lang="ts">
  import { initial, personName } from "../lib/people.ts";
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
    class="chk"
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
    {#if item.quantity}<span class="meta">{item.quantity}</span>{/if}
  </button>
  {#if !solo}
    <span
      class="av {item.addedBy}"
      role="img"
      aria-label="Dodane przez: {by}"
      title="Dodane przez: {by}"
    >
      {initial(by)}
    </span>
  {/if}
</li>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 54px;
    padding: 0 14px;
    border-top: 1px solid var(--line-2);
  }

  .row:first-child {
    border-top: 0;
  }

  .t {
    flex: 1;
    align-self: stretch;
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    padding: 11px 0;
    border: 0;
    background: none;
    text-align: left;
  }

  .t b {
    display: block;
    font-weight: 500;
    font-size: 15px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .done .t b {
    color: var(--ink-3);
    text-decoration: line-through;
  }

  .meta {
    display: block;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 12.5px;
  }

  .chk {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 2px solid var(--ink-3);
    border-radius: 50%;
    background: #fff;
    color: #fff;
  }

  .chk[aria-checked="true"] {
    background: var(--ink-3);
  }

  .chk svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .av {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--home);
    color: #fff;
    font: 600 11px/1 var(--num);
  }

  .av.p1 {
    background: var(--pine);
  }

  .av.p2 {
    background: var(--plum);
  }
</style>
