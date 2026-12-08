<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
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
<form class="qadd" onsubmit={quickAdd}>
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
  <h2 class="sec-h">{group.section}</h2>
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
  <div class="sec-h">
    <h2>W koszyku</h2>
    <button type="button" class="link" onclick={clearCart}>Wyczyść kupione</button>
  </div>
  <ul class="list" aria-label="W koszyku">
    {#each bought as item (item.id)}
      {@render row(item)}
    {/each}
  </ul>
{/if}
<p class="hint">Działy ustawiają się same po nazwie produktu, w kolejności jak w sklepie.</p>

<style>
  .qadd {
    display: flex;
    gap: 8px;
    margin-bottom: 4px;
  }

  .qadd input {
    flex: 1;
    min-width: 0;
    padding: 11px 13px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: #fff;
    color: var(--ink);
    font: 16px var(--ui);
  }

  .qadd input:focus {
    outline: 2px solid var(--ink);
    outline-offset: -1px;
  }

  .qadd button {
    flex: none;
    display: grid;
    place-items: center;
    width: 50px;
    border: 0;
    border-radius: 12px;
    background: var(--ink);
    color: #fff;
  }

  .qadd svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .sec-h {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin: 26px 0 9px;
    font: 600 17px/1.2 var(--num);
  }

  .sec-h h2 {
    margin: 0;
    font: inherit;
  }

  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink-2);
    font: 400 13px var(--ui);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .list {
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--line-2);
    border-radius: 16px;
    background: #fff;
    list-style: none;
  }

  .empty {
    margin: 14px 0 0;
    padding: 16px;
    border: 1px dashed var(--line);
    border-radius: 16px;
    background: #fff;
    color: var(--ink-3);
    font-size: 14px;
  }

  .hint {
    margin: 12px 4px 0;
    color: var(--ink-3);
    font-size: 12.5px;
  }
</style>
