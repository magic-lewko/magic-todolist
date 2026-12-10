<script lang="ts">
  import { untrack } from "svelte";
  import { createRow, deleteExpense, updateRow } from "../../lib/actions.ts";
  import { app } from "../../lib/app.svelte.ts";
  import { amountText, formatAmount, newExpense, parseAmount } from "../../lib/budget.ts";
  import { today } from "../../lib/dates.ts";
  import { isSolo } from "../../lib/people.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { sectionOptions } from "../../lib/shop.ts";
  import { hashFor } from "../../lib/tabs.ts";
  import type { ExpenseStart } from "../../lib/guess-forms.ts";
  import type { Expense, PersonId, Snapshot } from "../../lib/types.ts";

  let {
    snapshot,
    expense,
    initial,
    onDone,
  }: { snapshot: Snapshot; expense?: Expense; initial?: ExpenseStart; onDone: () => void } =
    $props();

  const first = untrack(() => snapshot.household.budget[0]?.category ?? "Inne");
  const start = untrack(() => initial);
  let amount = $state(
    untrack(() => (expense ? amountText(expense.amount) : (start?.amount ?? ""))),
  );
  let category = $state(untrack(() => expense?.category ?? start?.category ?? first));
  let note = $state(untrack(() => expense?.note ?? start?.note ?? ""));
  let date = $state(untrack(() => expense?.date ?? start?.date ?? today()));
  let paidBy = $state<PersonId | null>(
    untrack(() => (expense ? expense.paidBy : (start?.paidBy ?? snapshot.me))),
  );

  const grosze = $derived(parseAmount(amount));
  const wrong = $derived(amount.trim() !== "" && grosze === null);
  const categories = $derived(
    sectionOptions(
      snapshot.household.budget.map((line) => line.category),
      category,
    ),
  );
  const ready = $derived(grosze !== null && date !== "");

  async function add(value: number): Promise<void> {
    const values = newExpense(
      { date, amount: value, category, note, paidBy: paidBy ?? snapshot.me },
      snapshot.me,
    );
    await perform(createRow("expenses", rowId("w"), values, stamp()));
    onDone();
    if (app.tab !== "budzet") location.hash = hashFor("budzet");
  }

  async function save(row: Expense, value: number): Promise<void> {
    const values = { date, amount: value, category, note: note.trim(), paidBy };
    await perform(updateRow("expenses", row, values, stamp()));
    onDone();
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (!ready || grosze === null) return;
    void (expense ? save(expense, grosze) : add(grosze));
  }

  async function remove(row: Expense): Promise<void> {
    if (!window.confirm(`Usunąć wydatek ${formatAmount(row.amount)}?`)) return;
    await perform(deleteExpense(row, stamp()));
    onDone();
  }
</script>

<form onsubmit={submit}>
  <label class="field">
    <span class="lbl">Kwota</span>
    <span class="money">
      <input
        bind:value={amount}
        inputmode="decimal"
        placeholder="0,00"
        autocomplete="off"
        aria-invalid={wrong}
        aria-describedby={wrong ? "amount-error" : undefined}
      />
      <span class="unit" aria-hidden="true">zł</span>
    </span>
  </label>
  {#if wrong}<p class="error" id="amount-error">Wpisz kwotę, na przykład 45,90.</p>{/if}
  <fieldset class="field">
    <legend class="lbl">Kategoria</legend>
    <div class="chips">
      {#each categories as option (option)}
        <button
          type="button"
          aria-pressed={category === option}
          onclick={() => (category = option)}
        >
          {option}
        </button>
      {/each}
    </div>
  </fieldset>
  <label class="field">
    <span class="lbl">Na co (nieobowiązkowe)</span>
    <input bind:value={note} placeholder="np. Biedronka" autocomplete="off" />
  </label>
  <label class="field">
    <span class="lbl">Dzień</span>
    <input type="date" bind:value={date} />
  </label>
  {#if !isSolo(snapshot.household)}
    <fieldset class="field">
      <legend class="lbl">Kto płacił</legend>
      <div class="seg">
        {#each snapshot.household.people as person (person.id)}
          <button
            type="button"
            aria-pressed={paidBy === person.id}
            onclick={() => (paidBy = person.id)}
          >
            {person.name}
          </button>
        {/each}
      </div>
    </fieldset>
  {/if}
  <button class="btn" type="submit" disabled={!ready}>
    {expense ? "Zapisz" : "Dodaj wydatek"}
  </button>
  {#if expense}
    {@const row = expense}
    <button class="btn-danger" type="button" onclick={() => void remove(row)}>Usuń</button>
  {/if}
  <button class="btn-quiet" type="button" onclick={onDone}>Zamknij</button>
</form>

<style>
  fieldset {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .money {
    position: relative;
    display: block;
  }

  .money input {
    padding-right: 44px;
    font: 650 22px var(--num);
  }

  .unit {
    position: absolute;
    top: 50%;
    right: 14px;
    color: var(--ink-3);
    font: 600 16px var(--ui);
    transform: translateY(-50%);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chips button {
    min-height: 38px;
    padding: 0 13px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--surface);
    color: var(--ink-2);
    font: 600 13.5px var(--ui);
  }

  .chips button[aria-pressed="true"] {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
  }

  .seg {
    margin: 0;
  }
</style>
