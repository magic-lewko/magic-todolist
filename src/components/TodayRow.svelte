<script lang="ts">
  import { choreDone } from "../lib/actions.ts";
  import { app } from "../lib/app.svelte.ts";
  import type { TodayRow } from "../lib/day-view.ts";
  import { perform, stamp, toggle } from "../lib/session.ts";
  import type { IsoDate, Snapshot } from "../lib/types.ts";

  let { row, snapshot, day }: { row: TodayRow; snapshot: Snapshot; day: IsoDate } = $props();

  function done(): void {
    if (row.kind === "task") void toggle(row.task);
    else void perform(choreDone(row.chore, snapshot, day, stamp()));
  }

  function open(): void {
    app.sheet = row.kind === "task" ? { kind: "task", id: row.id } : { kind: "chore", id: row.id };
  }
</script>

<li>
  <button type="button" class="check {row.whose}" aria-label="Zrobione: {row.title}" onclick={done}
  ></button>
  <button type="button" class="open" onclick={open}>
    {row.title}
    {#if row.note}<small class:late={row.late}>{row.note}</small>{/if}
  </button>
</li>

<style>
  li {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 14px;
    align-items: start;
    padding: 8px 0;
  }

  .check {
    position: relative;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    padding: 0;
    border: 2px solid var(--mine);
    border-radius: 50%;
    background: transparent;
  }

  .check::after {
    position: absolute;
    inset: -8px -11px;
    content: "";
  }

  .check.other {
    border-color: var(--other);
  }

  .check.both {
    border-color: var(--both);
  }

  .check.plain {
    border-color: var(--ink-3);
  }

  .open {
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font-size: 16px;
    line-height: 1.35;
    text-align: left;
    overflow-wrap: anywhere;
  }

  small {
    display: block;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }

  small.late {
    color: var(--danger);
  }
</style>
