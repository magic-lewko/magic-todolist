<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { formatAmount, leftText, share, type MonthSummary } from "../lib/budget.ts";
  import { isSolo } from "../lib/people.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { summary, snapshot }: { summary: MonthSummary; snapshot: Snapshot } = $props();

  const over = $derived(summary.limit > 0 && summary.spent > summary.limit);
  const payers = $derived(
    isSolo(snapshot.household)
      ? []
      : snapshot.household.people.map((person) => ({
          person,
          mine: person.id === snapshot.me,
          spent: summary.byPerson.find((line) => line.person === person.id)?.spent ?? 0,
        })),
  );
  const width = (spent: number, limit: number) => `${Math.round(share(spent, limit) * 100)}%`;
</script>

<section class="card total" aria-label="Ten miesiąc">
  <p class="left" class:over>{leftText(summary.spent, summary.limit)}</p>
  <p class="of">
    Wydane {formatAmount(summary.spent)}{#if summary.limit > 0}&nbsp;z {formatAmount(
        summary.limit,
      )}{/if}
  </p>
  {#if summary.limit > 0}
    <div class="bar" class:over aria-hidden="true">
      <i style:width={width(summary.spent, summary.limit)}></i>
    </div>
  {/if}
  {#if payers.length > 0}
    <ul class="payers" aria-label="Kto płacił">
      {#each payers as payer (payer.person.id)}
        <li>
          <i class="dot" class:mine={payer.mine} aria-hidden="true"></i>
          <span>{payer.person.name}</span>
          <b>{formatAmount(payer.spent)}</b>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section class="cats" aria-labelledby="cats-title">
  <div class="head">
    <h2 id="cats-title">Kategorie</h2>
    <button type="button" class="link" onclick={() => (app.sheet = { kind: "budget" })}>
      Limity
    </button>
  </div>
  <ul class="card list">
    {#each summary.categories as line (line.category)}
      {@const lineOver = line.limit > 0 && line.spent > line.limit}
      <li class="cat">
        <div class="cat-top">
          <span class="cat-name">{line.category}</span>
          <span class="cat-sum" class:over={lineOver}>
            {formatAmount(line.spent)}{#if line.limit > 0}<span class="cat-limit">
                &nbsp;/ {formatAmount(line.limit)}
              </span>{/if}
          </span>
        </div>
        <div
          class="bar thin"
          class:over={lineOver}
          class:free={line.limit === 0}
          aria-hidden="true"
        >
          <i style:width={width(line.spent, line.limit)}></i>
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  .card {
    margin: 0;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
  }

  .total {
    padding: 16px 16px 14px;
  }

  .left {
    margin: 0;
    font: 650 26px/1.15 var(--num);
    letter-spacing: -0.01em;
  }

  .left.over,
  .cat-sum.over {
    color: var(--danger);
  }

  .of {
    margin: 4px 0 0;
    color: var(--ink-2);
    font-size: 14px;
  }

  .bar {
    height: 8px;
    margin-top: 12px;
    overflow: hidden;
    border-radius: 4px;
    background: var(--surface-2);
  }

  .bar i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
  }

  .bar.over i {
    background: var(--danger);
  }

  .bar.free i {
    background: var(--line-2);
  }

  .bar.thin {
    height: 5px;
    margin-top: 8px;
  }

  .payers {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin: 14px 0 0;
    padding: 12px 0 0;
    border-top: 1px solid var(--line);
    list-style: none;
    font-size: 14px;
  }

  .payers li {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .payers b {
    font: 650 14px var(--num);
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--other);
  }

  .dot.mine {
    background: var(--mine);
  }

  .cats {
    margin-top: 22px;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 2px 8px;
  }

  h2 {
    margin: 0;
    color: var(--ink-2);
    font: 650 14px var(--ui);
  }

  .link {
    min-height: 36px;
    padding: 0 4px;
    border: 0;
    background: none;
    color: var(--accent);
    font: 600 14px var(--ui);
  }

  .list {
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .cat {
    padding: 12px 14px;
    border-top: 1px solid var(--line);
  }

  .cat:first-child {
    border-top: 0;
  }

  .cat-top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .cat-name {
    font-weight: 560;
    font-size: 15px;
  }

  .cat-sum {
    font: 600 14px var(--num);
    white-space: nowrap;
  }

  .cat-limit {
    color: var(--ink-3);
    font-weight: 500;
  }
</style>
