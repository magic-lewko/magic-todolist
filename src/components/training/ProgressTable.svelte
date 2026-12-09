<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import type { ProgressRow } from "../../lib/training/sessions-view.ts";
  import { dayText, setText } from "../../lib/training/text.ts";

  let { rows, timed }: { rows: ProgressRow[]; timed: boolean } = $props();

  const SHORT = 6;
  let all = $state(false);
  const shown = $derived(all ? rows : rows.slice(0, SHORT));
</script>

<div class="card">
  <table class="num">
    <thead>
      <tr>
        <th scope="col">{t.progress.date}</th>
        <th scope="col">{t.progress.bestSet}</th>
        <th scope="col" class="end">{t.progress.change}</th>
      </tr>
    </thead>
    <tbody>
      {#each shown as row (row.id)}
        <tr>
          <td class="note">{dayText(row.date)}</td>
          <td class="strong">{setText(row.top, true, timed)}</td>
          <td class="end">
            {#if row.diff}
              <span class="tone {row.diff.tone}">{row.diff.text}</span>
            {:else}
              <span class="note">{t.progress.first}</span>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#if rows.length > SHORT && !all}
    <button type="button" class="text-btn" onclick={() => (all = true)}>
      {t.progress.showAll}
    </button>
  {/if}
</div>

<style>
  table {
    width: 100%;
    border-collapse: collapse;
  }

  th {
    padding: 0 0 6px;
    color: var(--ink-3);
    font: 600 12px var(--ui);
    text-align: left;
  }

  td {
    padding: 9px 0;
    border-top: 1px solid var(--line);
    font-size: 15px;
    vertical-align: baseline;
  }

  td + td,
  th + th {
    padding-left: 10px;
  }

  .end {
    text-align: right;
  }

  .strong {
    font-weight: 650;
  }
</style>
