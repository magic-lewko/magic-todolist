<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import ShopCart from "../components/ShopCart.svelte";
  import ShopRow from "../components/ShopRow.svelte";
  import { clearBought, createRow, toggleBought } from "../lib/actions.ts";
  import { app } from "../lib/app.svelte.ts";
  import { isSolo } from "../lib/people.ts";
  import { perform, rowId, stamp } from "../lib/session.ts";
  import { guessSection, newShopItem, shopGroups, shopSubtitle } from "../lib/shop.ts";
  import type { ShopItem, Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  let name = $state("");
  let input: HTMLInputElement;

  const groups = $derived(shopGroups(snapshot.shopping, snapshot.household.sections));
  const bought = $derived(snapshot.shopping.filter((item) => item.bought));
  const left = $derived(snapshot.shopping.length - bought.length);
  const solo = $derived(isSolo(snapshot.household));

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
    household={snapshot.household}
    {solo}
    ontoggle={() => void perform(toggleBought(item, stamp()))}
    onopen={() => (app.sheet = { kind: "shop", id: item.id })}
  />
{/snippet}

<ScreenHeader sub={shopSubtitle(left)} title="Zakupy" {snapshot} />
<form class="qa" onsubmit={quickAdd}>
  <input
    bind:this={input}
    bind:value={name}
    placeholder="Dodaj produkt, np. ser żółty"
    aria-label="Nazwa produktu"
    autocomplete="off"
    enterkeyhint="done"
  />
  <button type="submit" aria-label="Dodaj do listy">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
  </button>
</form>

{#each groups as group (group.section)}
  <div class="sub-h">
    <h2>{group.section}</h2>
    <span class="n">{group.items.length}</span>
  </div>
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
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 6px 6px 14px;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
  }

  .qa:has(input:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .qa input {
    flex: 1;
    min-width: 0;
    padding: 8px 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: 16px var(--ui);
    outline: none;
  }

  .qa input::placeholder {
    color: var(--ink-3);
  }

  .qa button {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: calc(var(--radius) - 4px);
    background: var(--accent);
    color: var(--on-accent);
  }

  .qa svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .sub-h {
    display: flex;
    align-items: baseline;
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

  .n {
    color: var(--ink-3);
    font: 600 13px var(--num);
  }

  .list {
    margin: 0;
    padding: 0;
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
    list-style: none;
  }

  .empty {
    margin: 14px 0 0;
    padding: 16px;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink-3);
    font-size: 14px;
  }
</style>
