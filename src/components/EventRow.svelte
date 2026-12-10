<script lang="ts">
  import type { DayEntry } from "../lib/calendar.ts";

  let { entry, meta }: { entry: DayEntry; meta: string } = $props();
</script>

<li class="ev">
  <div class="tm" class:note={entry.kind !== "timed"}>
    {entry.time}
    {#if entry.until}<small>{entry.until}</small>{/if}
  </div>
  <i class="bar {entry.whose}" aria-hidden="true"></i>
  <div class="t">
    <b>{entry.event.title}</b>
    <div class="meta">{meta}</div>
  </div>
</li>

<style>
  .ev {
    display: grid;
    grid-template-columns: 48px 3px 1fr;
    column-gap: 12px;
    padding: 8px 0;
  }

  .tm {
    font-size: 15px;
    line-height: 1.45;
    font-variant-numeric: tabular-nums;
  }

  .tm small {
    display: block;
    color: var(--ink-3);
    font-size: 13px;
  }

  .tm.note {
    color: var(--ink-3);
    font-size: 13px;
  }

  .bar {
    border-radius: 2px;
  }

  .bar.mine {
    background: var(--mine);
  }

  .bar.other {
    background: var(--other);
  }

  .bar.both {
    background: var(--both);
  }

  .t {
    min-width: 0;
  }

  .t b {
    display: block;
    font-weight: 400;
    font-size: 16px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .meta {
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }
</style>
