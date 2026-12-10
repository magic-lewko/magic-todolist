<script lang="ts">
  import { untrack } from "svelte";
  import { createRow, deleteShopItem, updateRow } from "../../lib/actions.ts";
  import { app } from "../../lib/app.svelte.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { capitalise, guessSection, newShopItem, sectionOptions } from "../../lib/shop.ts";
  import { hashFor } from "../../lib/tabs.ts";
  import type { ShopStart } from "../../lib/guess-forms.ts";
  import type { ShopItem, Snapshot } from "../../lib/types.ts";

  let {
    snapshot,
    item,
    initial,
    onDone,
  }: { snapshot: Snapshot; item?: ShopItem; initial?: ShopStart; onDone: () => void } = $props();

  let name = $state(untrack(() => item?.name ?? initial?.name ?? ""));
  let quantity = $state(untrack(() => item?.quantity ?? ""));
  let chosen = $state<string | null>(
    untrack(() => (item ? item.section || null : initial?.section) ?? null),
  );

  const sections = $derived(snapshot.household.sections);
  const section = $derived(chosen ?? guessSection(name, sections));
  const options = $derived(sectionOptions(sections, section));
  const ready = $derived(name.trim() !== "");

  async function add(): Promise<void> {
    const values = newShopItem(name, quantity, section, snapshot.me);
    await perform(createRow("shopping", rowId("s"), values, stamp()));
    onDone();
    if (app.tab !== "zakupy") location.hash = hashFor("zakupy");
  }

  async function save(row: ShopItem): Promise<void> {
    const values = { name: capitalise(name), quantity: quantity.trim(), section };
    await perform(updateRow("shopping", row, values, stamp()));
    onDone();
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (!ready) return;
    void (item ? save(item) : add());
  }

  async function remove(row: ShopItem): Promise<void> {
    if (!window.confirm(`Usunąć „${row.name}” z listy?`)) return;
    await perform(deleteShopItem(row, stamp()));
    onDone();
  }
</script>

<form onsubmit={submit}>
  <label class="field">
    <span class="lbl">Co kupić?</span>
    <input bind:value={name} placeholder="np. Ser żółty" autocomplete="off" />
  </label>
  <div class="two">
    <label class="cell">
      <span class="lbl">Ilość</span>
      <input bind:value={quantity} placeholder="np. 2 szt." autocomplete="off" />
    </label>
    <label class="cell">
      <span class="lbl">Dział</span>
      <select bind:value={() => section, (value) => (chosen = value)}>
        {#each options as option (option)}
          <option value={option}>{option}</option>
        {/each}
      </select>
    </label>
  </div>
  <button class="btn" type="submit" disabled={!ready}>{item ? "Zapisz" : "Dodaj do listy"}</button>
  {#if item}
    {@const row = item}
    <button class="btn-danger" type="button" onclick={() => void remove(row)}>Usuń</button>
  {/if}
  <button class="btn-quiet" type="button" onclick={onDone}>Zamknij</button>
</form>

<style>
  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 12px;
  }

  .cell {
    display: block;
    min-width: 0;
  }
</style>
