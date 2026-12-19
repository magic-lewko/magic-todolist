<script lang="ts">
  import { untrack } from "svelte";
  import { createRow } from "../../lib/actions.ts";
  import { app } from "../../lib/app.svelte.ts";
  import { editSaver } from "../../lib/autosave.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { capitalise, guessSection, newShopItem, sectionOptions } from "../../lib/shop.ts";
  import { hashFor } from "../../lib/tabs.ts";
  import type { ShopStart } from "../../lib/guess-forms.ts";
  import type { ShopItem, Snapshot } from "../../lib/types.ts";
  import { removeItem } from "../../lib/undoable.ts";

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

  let removed = false;
  const opened = untrack(() => item);
  const saver = opened && editSaver("shopping", opened);

  /** Editing saves itself when the app hides and when the sheet closes (T17). */
  function saveEdit(): void {
    if (removed || !opened || !saver || !ready) return;
    if (!app.snapshot?.shopping.some((entry) => entry.id === opened.id)) return;
    const values = { name: capitalise(name), quantity: quantity.trim(), section };
    void perform(saver.save(values, stamp()));
  }

  $effect(() => {
    if (!saver) return;
    const onHide = () => document.visibilityState === "hidden" && saveEdit();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      saveEdit();
    };
  });

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (item) onDone();
    else if (ready) void add();
  }

  function remove(row: ShopItem): void {
    removed = true;
    onDone();
    void removeItem(row);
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
  {#if item}
    {@const row = item}
    <button class="btn-danger" type="button" onclick={() => remove(row)}>Usuń produkt</button>
  {:else}
    <button class="btn" type="submit" disabled={!ready}>Dodaj do listy</button>
  {/if}
</form>

<style>
  .two {
    display: grid;
    margin-bottom: 4px;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 12px;
  }

  .cell {
    display: block;
    min-width: 0;
  }
</style>
