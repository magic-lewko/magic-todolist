<script lang="ts">
  import BudgetSummary from "../components/BudgetSummary.svelte";
  import ExpenseList from "../components/ExpenseList.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import { monthOf, monthSummary, monthTitle, shiftMonth } from "../lib/budget.ts";
  import { today } from "../lib/dates.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const current = monthOf(today());
  let month = $state(current);
  const summary = $derived(monthSummary(snapshot.expenses, snapshot.household.budget, month));
</script>

<ScreenHeader sub="" title="Budżet" {snapshot} />
<div class="months" role="group" aria-label="Miesiąc">
  <button
    type="button"
    class="step"
    aria-label="Poprzedni miesiąc"
    onclick={() => (month = shiftMonth(month, -1))}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" /></svg>
  </button>
  <p class="month" aria-live="polite">{monthTitle(month)}</p>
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
<ExpenseList expenses={summary.expenses} {snapshot} />

<style>
  .months {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 12px;
  }

  .month {
    flex: 1;
    margin: 0;
    font: 650 17px/1.2 var(--title);
    text-align: center;
  }

  .step {
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--surface);
    color: var(--ink);
  }

  .step:disabled {
    color: var(--ink-3);
    opacity: 0.45;
  }

  .step svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
