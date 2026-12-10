<script lang="ts">
  import { formatAmount, share, type MonthSummary } from "../lib/budget.ts";
  import { categoryText, headline } from "../lib/budget-view.ts";
  import { isSolo } from "../lib/people.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { summary, snapshot }: { summary: MonthSummary; snapshot: Snapshot } = $props();

  const head = $derived(headline(summary.spent, summary.limit));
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

<section aria-label="Ten miesiąc">
  <p class="big" class:over={head.over}>{head.amount}<small>&nbsp;zł</small></p>
  <p class="under">{head.under}</p>
  {#if summary.limit > 0}
    <div class="meter" class:over={head.over} aria-hidden="true">
      <span style:width={width(summary.spent, summary.limit)}></span>
    </div>
  {/if}
  {#if payers.length > 0}
    <ul class="payers" aria-label="Kto płacił">
      {#each payers as payer (payer.person.id)}
        <li>
          <i class="dot" class:mine={payer.mine} aria-hidden="true"></i>{payer.person.name}
          <span class="num">{formatAmount(payer.spent)}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<section aria-label="Kategorie">
  <ul class="cats">
    {#each summary.categories as line (line.category)}
      {@const lineOver = line.limit > 0 && line.spent > line.limit}
      <li>
        <div class="row">
          {line.category}
          <b class:over={lineOver}>{categoryText(line)}</b>
        </div>
        <div class="meter" class:over={lineOver} class:free={line.limit === 0} aria-hidden="true">
          <span style:width={width(line.spent, line.limit)}></span>
        </div>
      </li>
    {/each}
  </ul>
</section>

<style>
  .big {
    margin: 0;
    font: 650 52px/1 var(--title);
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }

  .big small {
    color: var(--ink-2);
    font-size: 26px;
    font-weight: 600;
    letter-spacing: 0;
  }

  .big.over {
    color: var(--danger);
  }

  .under {
    margin: 10px 0 18px;
    color: var(--ink-2);
    font-size: 15px;
  }

  .meter {
    height: 4px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--line-2);
  }

  .meter span {
    display: block;
    height: 100%;
    background: var(--ink);
  }

  .meter.over span {
    background: var(--danger);
  }

  .payers {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 18px;
    margin: 12px 0 0;
    padding: 0;
    color: var(--ink-3);
    font-size: 14px;
    list-style: none;
  }

  .payers li {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .dot {
    align-self: center;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--other);
  }

  .dot.mine {
    background: var(--mine);
  }

  .num {
    font-variant-numeric: tabular-nums;
  }

  .cats {
    margin: 26px 0 0;
    padding: 0;
    list-style: none;
  }

  .cats li {
    padding: 9px 0 10px;
  }

  .row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    font-size: 16px;
  }

  .row b {
    color: var(--ink-3);
    font-weight: 400;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .row b.over {
    color: var(--danger);
  }

  .cats .meter {
    height: 2px;
    margin-top: 8px;
  }

  .cats .meter span {
    background: var(--ink-3);
  }

  .cats .meter.over span {
    background: var(--danger);
  }

  .cats .meter.free span {
    background: var(--line);
  }
</style>
