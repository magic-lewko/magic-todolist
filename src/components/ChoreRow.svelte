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
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 11px 14px;
    border-top: 1px solid var(--line);
  }

  .row:first-child {
    border-top: 0;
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
    font-weight: 560;
    font-size: 15px;
    line-height: 1.3;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }

  .meta > span + span {
    margin-left: 8px;
    padding-left: 8px;
    border-left: 1px solid var(--line);
  }

  .late {
    color: var(--danger);
    font-weight: 600;
  }

  .bar {
    height: 4px;
    margin-top: 9px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--surface-2);
  }

  .bar i {
    display: block;
    height: 100%;
    border-radius: 2px;
    background: var(--ink-3);
  }

  .bar.soon i {
    background: var(--warn);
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
    background: var(--surface-2);
    color: var(--ink);
    font: 600 13px var(--ui);
  }

  .btn-sm:active {
    background: var(--line);
  }
</style>
