<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import ShopCart from "../components/ShopCart.svelte";
  import ShopRow from "../components/ShopRow.svelte";
  import { createRow } from "../lib/actions.ts";
  import { app } from "../lib/app.svelte.ts";
  import { perform, rowId, stamp } from "../lib/session.ts";
  import { guessSection, newShopItem, shopGroups, shopSubtitle } from "../lib/shop.ts";
  import type { ShopItem, Snapshot } from "../lib/types.ts";
  import { clearCart, tickItem } from "../lib/undoable.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  let name = $state("");
  let input: HTMLInputElement;

  const groups = $derived(shopGroups(snapshot.shopping, snapshot.household.sections));
  const bought = $derived(snapshot.shopping.filter((item) => item.bought));
  const left = $derived(snapshot.shopping.length - bought.length);
  const groupId = $props.id();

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
</script>

{#snippet row(item: ShopItem)}
  <ShopRow
    {item}
    ontoggle={() => void tickItem(item)}
    onopen={() => (app.sheet = { kind: "shop", id: item.id })}
  />
{/snippet}

<ScreenHeader sub={shopSubtitle(left)} title="Zakupy" />
<form class="qa" onsubmit={quickAdd}>
  <button type="submit" class="plus" aria-label="Dodaj do listy">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
  </button>
  <input
    bind:this={input}
    bind:value={name}
    placeholder="Dodaj produkt"
    aria-label="Nazwa produktu"
    autocomplete="off"
    enterkeyhint="done"
  />
</form>
{#each groups as group, index (group.section)}
  <div class="sec"><h2 id="{groupId}-{index}">{group.section}</h2></div>
  <ul class="list" aria-labelledby="{groupId}-{index}">
    {#each group.items as item (item.id)}
      {@render row(item)}
    {/each}
  </ul>
{/each}
{#if left === 0}
  <p class="empty-note">Lista jest pusta. Wpisz produkt powyżej, a sam trafi do działu.</p>
{/if}
{#if bought.length > 0}
  <ShopCart items={bought} {row} onclear={() => void clearCart(snapshot.shopping)} />
{/if}

<style>
  .qa {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 12px;
    align-items: center;
    min-height: 48px;
    border-radius: 10px;
  }

  .qa:has(input:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .plus {
    position: relative;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--ink-3);
  }

  .plus::after {
    content: "";
    position: absolute;
    inset: -12px;
  }

  .plus svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .qa input {
    min-width: 0;
    padding: 12px 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: 16px/1.35 var(--ui);
  }

  .qa input:focus-visible {
    outline: none;
  }

  .qa input::placeholder {
    color: var(--ink-3);
  }
</style>
