<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import ShopCart from "../components/ShopCart.svelte";
  import ShopRow from "../components/ShopRow.svelte";
  import { clearBought, createRow, toggleBought } from "../lib/actions.ts";
  import { app } from "../lib/app.svelte.ts";
  import { perform, rowId, stamp } from "../lib/session.ts";
  import { guessSection, newShopItem, shopGroups, shopSubtitle } from "../lib/shop.ts";
  import type { ShopItem, Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  let name = $state("");
  let input: HTMLInputElement;

  const groups = $derived(shopGroups(snapshot.shopping, snapshot.household.sections));
  const bought = $derived(snapshot.shopping.filter((item) => item.bought));
  const left = $derived(snapshot.shopping.length - bought.length);

  function quickAdd(event: SubmitEvent): void {
    event.preventDefault();
    input.focus({ preventScroll: true });
    const text = name.trim();
    if (text === "") return;
    name = "";
    const section = guessSection(text, snapshot.household.sections);
    const values = newShopItem(text, "", section, snapshot.me);
    void perform(createRow("shopping", rowId("s"), values, stamp()));
  }

  function clearCart(): void {
    if (!window.confirm(`Usunąć kupione z listy (${bought.length})?`)) return;
    void perform(...clearBought(snapshot.shopping, stamp));
  }
</script>

{#snippet row(item: ShopItem)}
  <ShopRow
    {item}
    ontoggle={() => void perform(toggleBought(item, stamp()))}
    onopen={() => (app.sheet = { kind: "shop", id: item.id })}
  />
{/snippet}

<ScreenHeader sub={shopSubtitle(left)} title="Zakupy" {snapshot} />
<form class="qa" onsubmit={quickAdd}>
  <input
    bind:this={input}
    bind:value={name}
    placeholder="Dodaj produkt"
    aria-label="Nazwa produktu"
    autocomplete="off"
    enterkeyhint="done"
  />
  <button type="submit" class="plus" aria-label="Dodaj do listy">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12" /></svg>
  </button>
</form>

{#each groups as group (group.section)}
  <h2 class="group">{group.section}</h2>
  <ul class="list" aria-label={group.section}>
    {#each group.items as item (item.id)}
      {@render row(item)}
    {/each}
  </ul>
{/each}
{#if left === 0}
  <p class="empty">Lista jest pusta. Wpisz produkt powyżej, a sam trafi do działu.</p>
{/if}

{#if bought.length > 0}
  <ShopCart items={bought} {row} onclear={clearCart} />
{/if}

<style>
  .qa {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 14px;
    align-items: center;
    padding: 2px 0;
    border-bottom: 1px solid transparent;
  }

  .qa:has(input:focus-visible) {
    border-bottom-color: var(--focus);
  }

  .plus {
    order: -1;
    position: relative;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 2px dashed var(--line);
    border-radius: 50%;
    background: transparent;
    color: var(--ink-3);
  }

  .plus::after {
    content: "";
    position: absolute;
    inset: -11px;
  }

  .plus svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
  }

  .qa input {
    min-width: 0;
    padding: 8px 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: 16px/1.35 var(--ui);
  }

  .qa input:focus-visible {
    outline: none;
  }

  .qa:has(input:focus-visible) .plus {
    border-style: solid;
    border-color: var(--ink-3);
  }

  .qa input::placeholder {
    color: var(--ink-3);
  }

  .group {
    margin: 22px 0 0;
    color: var(--ink-3);
    font: 600 13px/1.5 var(--ui);
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .empty {
    margin: 18px 0 0;
    color: var(--ink-3);
    font-size: 15px;
    line-height: 1.5;
  }
</style>
