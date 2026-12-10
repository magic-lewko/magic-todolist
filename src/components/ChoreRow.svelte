<script lang="ts">
  import { choreDone } from "../lib/actions.ts";
  import { app } from "../lib/app.svelte.ts";
  import { dueLabel, everyLabel, progress, turnLabel } from "../lib/chores.ts";
  import { perform, stamp } from "../lib/session.ts";
  import type { Chore, IsoDate, Snapshot } from "../lib/types.ts";

  let { chore, snapshot, day }: { chore: Chore; snapshot: Snapshot; day: IsoDate } = $props();

  const due = $derived(dueLabel(chore, day));
  const turn = $derived(turnLabel(chore, snapshot));
  const bar = $derived(progress(chore, day));

  function done(): void {
    void perform(choreDone(chore, snapshot, day, stamp()));
  }
</script>

<li class="row">
  <div class="t">
    <button
      type="button"
      class="name"
      onclick={() => (app.sheet = { kind: "chore", id: chore.id })}
    >
      {chore.name}
    </button>
    <div class="meta">
      <span class:late={due.late}>{due.text}</span>
      {#if turn}<span>{turn}</span>{/if}
      <span>{everyLabel(chore.everyDays)}</span>
    </div>
    <div class="bar {bar.tone}" aria-hidden="true"><i style:width="{bar.width}%"></i></div>
  </div>
  <button type="button" class="btn-sm" aria-label="Zrobione: {chore.name}" onclick={done}>
    Zrobione
  </button>
</li>

<style>
  .row {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 10px 0;
  }

  .t {
    flex: 1;
    min-width: 0;
  }

  .name {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    font-size: 16px;
    line-height: 1.35;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 6px;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }

  .meta > span + span::before {
    content: "·";
    margin-right: 6px;
  }

  .late {
    color: var(--danger);
  }

  .bar {
    height: 2px;
    margin-top: 8px;
    overflow: hidden;
    background: var(--line-2);
  }

  .bar i {
    display: block;
    height: 100%;
    background: var(--ink-3);
  }

  .bar.soon i {
    background: var(--ink);
  }

  .bar.late i {
    background: var(--danger);
  }

  .btn-sm {
    flex: none;
    min-height: 36px;
    padding: 0 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font: 600 13px var(--ui);
  }

  .btn-sm:active {
    background: var(--surface-2);
  }
</style>
