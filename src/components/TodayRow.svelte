<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import type { TodayRow } from "../lib/day-view.ts";
  import { tickTask } from "../lib/undoable.ts";

  let { row }: { row: TodayRow } = $props();
</script>

<li class="row">
  <button
    type="button"
    class="ck {row.whose}"
    role="checkbox"
    aria-checked="false"
    aria-label="Zrobione: {row.title}"
    onclick={() => void tickTask(row.task)}
  ></button>
  <div class="t">
    <button type="button" class="open" onclick={() => (app.sheet = { kind: "task", id: row.id })}>
      {row.title}
    </button>
    {#if row.note}<small class="note" class:late={row.late}>{row.note}</small>{/if}
  </div>
</li>

<style>
  .t {
    grid-column: 2 / 4;
    min-width: 0;
  }
</style>
