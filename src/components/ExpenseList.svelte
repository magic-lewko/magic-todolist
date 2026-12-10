<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { expenseDays, formatAmount } from "../lib/budget.ts";
  import { dayLabel, today } from "../lib/dates.ts";
  import { isSolo } from "../lib/people.ts";
  import type { Expense, Snapshot } from "../lib/types.ts";

  let { id, expenses, snapshot }: { id?: string; expenses: Expense[]; snapshot: Snapshot } =
    $props();

  const days = $derived(expenseDays(expenses));
  const solo = $derived(isSolo(snapshot.household));
  const day = today();

  function label(date: string): string {
    const text = dayLabel(date, day);
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  }

  function payer(item: Expense): { name: string; mine: boolean } | null {
    const person = snapshot.household.people.find((one) => one.id === item.paidBy);
    return solo || !person ? null : { name: person.name, mine: person.id === snapshot.me };
  }
</script>

<section {id} class="spent" aria-label="Wydatki">
  {#each days as group (group.date)}
    <div class="day">
      <h3>{label(group.date)}</h3>
      <span class="num">{formatAmount(group.total)}</span>
    </div>
    <ul class="list">
      {#each group.items as item (item.id)}
        {@const who = payer(item)}
        <li>
          <button
            type="button"
            class="row"
            onclick={() => (app.sheet = { kind: "expense", id: item.id })}
          >
            <span class="t">
              <span class="name">{item.note || item.category}</span>
              <small>
                {#if item.note}<span>{item.category}</span>{/if}
                {#if who}
                  <span class="who">
                    <i class:mine={who.mine} aria-hidden="true"></i>{who.name}
                  </span>
                {/if}
              </small>
            </span>
            <span class="amount num">{formatAmount(item.amount)}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/each}
</section>

<style>
  .spent {
    margin-top: 10px;
  }

  .day {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin: 22px 0 0;
    color: var(--ink-3);
    font-size: 13px;
  }

  h3 {
    margin: 0;
    font: 600 13px/1.5 var(--ui);
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    padding: 8px 0;
    border: 0;
    background: none;
    color: var(--ink);
    text-align: left;
  }

  .t {
    flex: 1;
    min-width: 0;
  }

  .name {
    display: block;
    font-size: 16px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  small {
    display: flex;
    flex-wrap: wrap;
    gap: 0 10px;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }

  small:empty {
    display: none;
  }

  .who {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .who i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--other);
  }

  .who i.mine {
    background: var(--mine);
  }

  .num {
    font-variant-numeric: tabular-nums;
  }

  .amount {
    flex: none;
    font-size: 15px;
  }
</style>
