<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import type { WeekSets } from "../../lib/training/types.ts";

  let { weeks, current }: { weeks: WeekSets[]; current: number | undefined } = $props();

  const numbers = $derived(weeks.map((_, w) => w + 1));
</script>

<div class="wrap">
  <table class="num">
    <caption>{t.log.weeks}</caption>
    <thead>
      <tr>
        <th scope="row">{t.log.weekShort}</th>
        {#each numbers as n (n)}
          <th
            scope="col"
            class:now={current === n}
            aria-current={current === n ? "true" : undefined}
          >
            {n}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">{t.log.setsShort}</th>
        {#each weeks as week, w (w)}
          <td class:now={current === w + 1}>{week.sets}</td>
        {/each}
      </tr>
      <tr>
        <th scope="row">{t.log.rpeShort}</th>
        {#each weeks as week, w (w)}
          <td class:now={current === w + 1}>{week.rpe ?? "-"}</td>
        {/each}
      </tr>
    </tbody>
  </table>
</div>

<style>
  .wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  caption {
    padding-bottom: 4px;
    color: var(--ink-3);
    font: 13px var(--ui);
    text-align: left;
  }

  th,
  td {
    min-width: 1.75rem;
    padding: 4px 2px;
    border-top: 1px solid var(--line);
    font-weight: 400;
    text-align: center;
  }

  th[scope="row"] {
    padding-right: 8px;
    color: var(--ink-3);
    font-family: var(--ui);
    text-align: left;
  }

  .now {
    background: var(--surface-2);
    font-weight: 700;
  }
</style>
