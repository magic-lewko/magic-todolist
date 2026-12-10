<script lang="ts">
  import { untrack } from "svelte";
  import { createRow, deleteRow, updateRow } from "../../lib/actions.ts";
  import { INTERVALS, MAX_EVERY_DAYS, validEveryDays } from "../../lib/chores.ts";
  import { otherPerson } from "../../lib/people.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import type { ChoreStart } from "../../lib/guess-forms.ts";
  import type { Chore, PersonId, Snapshot } from "../../lib/types.ts";

  let {
    snapshot,
    chore,
    initial,
    onDone,
  }: { snapshot: Snapshot; chore?: Chore; initial?: ChoreStart; onDone: () => void } = $props();

  const start = untrack(() => {
    const given = initial ?? { name: "", everyDays: 7, turn: snapshot.me };
    return chore
      ? { name: chore.name, days: chore.everyDays, turn: chore.nextTurn ?? snapshot.me }
      : { name: given.name, days: given.everyDays, turn: given.turn };
  });

  let name = $state(start.name);
  let days = $state<number | null | undefined>(start.days);
  let turn = $state<PersonId>(start.turn);

  const other = $derived(otherPerson(snapshot.household, snapshot.me));
  const everyDays = $derived(validEveryDays(days));
  const ready = $derived(name.trim() !== "" && everyDays !== null);
  const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

  async function save(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!ready || everyDays === null) return;
    const nextTurn = other ? turn : (chore?.nextTurn ?? snapshot.me);
    const values = { name: name.trim(), everyDays, nextTurn };
    if (chore) await perform(updateRow("chores", chore, values, stamp()));
    else {
      const row = { ...values, lastDone: null, lastBy: null };
      await perform(createRow("chores", rowId("c"), row, stamp()));
    }
    onDone();
  }

  async function remove(): Promise<void> {
    if (!chore || !window.confirm(`Usunąć obowiązek „${chore.name}”?`)) return;
    const from = { name: chore.name, everyDays: chore.everyDays };
    await perform(deleteRow("chores", chore.id, stamp(), from));
    onDone();
  }
</script>

<form class:edit={chore !== undefined} onsubmit={save}>
  <label class="field">
    <span class="lbl">Nazwa</span>
    <input bind:value={name} placeholder="np. Wynieść śmieci" autocomplete="off" />
  </label>

  <div class="field">
    <span class="lbl">Co ile dni</span>
    <div class="seg" role="group" aria-label="Co ile dni">
      {#each INTERVALS as item (item.days)}
        <button type="button" aria-pressed={days === item.days} onclick={() => (days = item.days)}>
          {capital(item.label)}
        </button>
      {/each}
    </div>
  </div>
  <label class="field">
    <span class="lbl">Inna liczba dni</span>
    <input type="number" inputmode="numeric" min="1" max={MAX_EVERY_DAYS} bind:value={days} />
  </label>
  {#if everyDays === null}
    <p class="error">Wpisz liczbę dni od 1 do {MAX_EVERY_DAYS}.</p>
  {/if}

  {#if other}
    <div class="field turn">
      <span class="lbl">Czyja kolej</span>
      <div class="seg" role="group" aria-label="Czyja kolej">
        <button
          type="button"
          aria-pressed={turn === snapshot.me}
          onclick={() => (turn = snapshot.me)}
        >
          Ty
        </button>
        <button type="button" aria-pressed={turn === other.id} onclick={() => (turn = other.id)}>
          {other.name}
        </button>
      </div>
    </div>
  {/if}

  <button class="btn" type="submit" disabled={!ready}>
    {chore ? "Zapisz" : "Dodaj obowiązek"}
  </button>
  {#if chore}
    <button class="btn-danger" type="button" onclick={() => void remove()}>Usuń</button>
  {/if}
</form>

<style>
  .edit {
    margin-top: 14px;
  }

  .seg button {
    line-height: 1.25;
  }

  .turn {
    margin-top: 12px;
  }
</style>
