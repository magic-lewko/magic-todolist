<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { expenseDays, formatAmount } from "../lib/budget.ts";
  import { dayLabel, today } from "../lib/dates.ts";
  import { isSolo } from "../lib/people.ts";
  import type { Expense, Snapshot } from "../lib/types.ts";

  let { expenses, snapshot }: { expenses: Expense[]; snapshot: Snapshot } = $props();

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

<section class="spent" aria-labelledby="spent-title">
  <h2 id="spent-title">Wydatki</h2>
  {#if days.length === 0}
    <p class="empty">Brak wydatków w tym miesiącu. Dodaj pierwszy przyciskiem plus.</p>
  {:else}
    {#each days as group (group.date)}
      <div class="day">
        <h3>{label(group.date)}</h3>
        <span>{formatAmount(group.total)}</span>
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
                <span class="meta">
                  {#if item.note}<span>{item.category}</span>{/if}
                  {#if who}
                    <span class="who">
                      <i class:mine={who.mine} aria-hidden="true"></i>{who.name}
                    </span>
                  {/if}
                </span>
              </span>
              <span class="amount">{formatAmount(item.amount)}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/each}
  {/if}
</section>

<style>
  .spent {
    margin-top: 22px;
  }

  h2 {
    margin: 0 2px 8px;
    color: var(--ink-2);
    font: 650 14px var(--ui);
  }

  .day {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin: 14px 4px 6px;
    color: var(--ink-3);
    font-size: 13px;
  }

  .day:first-of-type {
    margin-top: 0;
  }

  h3 {
    margin: 0;
    font: 600 13px var(--ui);
  }

  .day span {
    font-family: var(--num);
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

  li + li {
    border-top: 1px solid var(--line);
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 56px;
    padding: 10px 14px;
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
    font-weight: 560;
    font-size: 15px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 8px;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }

  .meta:empty {
    display: none;
  }

  .who {
    display: inline-flex;
    align-items: center;
    gap: 5px;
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

  .amount {
    flex: none;
    font: 650 15px var(--num);
  }

  .empty {
    margin: 0;
    padding: 16px;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink-3);
    font-size: 14px;
  }
</style>
