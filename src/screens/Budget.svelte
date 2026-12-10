<script lang="ts">
  import BudgetSummary from "../components/BudgetSummary.svelte";
  import ExpenseList from "../components/ExpenseList.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import { app } from "../lib/app.svelte.ts";
  import { monthOf, monthSummary, monthTitle, shiftMonth } from "../lib/budget.ts";
  import { expensesLink } from "../lib/budget-view.ts";
  import { today } from "../lib/dates.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const current = monthOf(today());
  let month = $state(current);
  let listOpen = $state(false);
  const summary = $derived(monthSummary(snapshot.expenses, snapshot.household.budget, month));
  const count = $derived(summary.expenses.length);
  const listId = $props.id();
</script>

<ScreenHeader sub="" title="Budżet" hidden {snapshot} />
<div class="months" role="group" aria-label="Miesiąc">
  <p class="month" aria-live="polite">{monthTitle(month)}</p>
  <button
    type="button"
    class="step"
    aria-label="Poprzedni miesiąc"
    onclick={() => (month = shiftMonth(month, -1))}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" /></svg>
  </button>
  <button
    type="button"
    class="step"
    aria-label="Następny miesiąc"
    disabled={month >= current}
    onclick={() => (month = shiftMonth(month, 1))}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
  </button>
</div>
<BudgetSummary {summary} {snapshot} />
<div class="quiet">
  {#if count > 0}
    <button
      type="button"
      class="link"
      aria-expanded={listOpen}
      aria-controls={listId}
      onclick={() => (listOpen = !listOpen)}
    >
      {expensesLink(count, month)}
    </button>
  {:else}
    <p>{expensesLink(0, month)}. Dodaj pierwszy przyciskiem plus.</p>
  {/if}
  <button type="button" class="link soft" onclick={() => (app.sheet = { kind: "budget" })}>
    Zmień limity
  </button>
</div>
{#if listOpen && count > 0}
  <ExpenseList id={listId} expenses={summary.expenses} {snapshot} />
{/if}

<style>
  .months {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
  }

  .month {
    flex: 1;
    margin: 0;
    color: var(--ink-3);
    font-size: 14px;
  }

  .step {
    display: grid;
    width: 40px;
    height: 40px;
    margin: -10px 0;
    place-items: center;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink-3);
  }

  .step:last-child {
    margin-right: -12px;
  }

  .step:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .step svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .quiet {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 16px;
    margin: 18px 0 0;
    color: var(--ink-3);
    font-size: 15px;
    line-height: 1.5;
  }

  .quiet p {
    margin: 0;
  }

  .link {
    margin: -10px 0;
    padding: 10px 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    text-decoration: underline;
    text-decoration-color: var(--line);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  .link.soft {
    color: var(--ink-3);
    font-size: 14px;
  }
</style>
