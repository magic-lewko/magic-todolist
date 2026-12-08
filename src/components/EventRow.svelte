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
    grid-template-columns: 48px 4px 1fr;
    gap: 12px;
    padding: 12px 14px;
    border-top: 1px solid var(--line-2);
  }

  .ev:first-child {
    border-top: 0;
  }

  .tm {
    font: 500 15px/1.25 var(--num);
  }

  .tm small {
    display: block;
    color: var(--ink-3);
    font-size: 12.5px;
  }

  .tm.note {
    color: var(--ink-2);
    font-size: 12.5px;
    line-height: 1.3;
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
    background: var(--home);
  }

  .t {
    min-width: 0;
  }

  .t b {
    display: block;
    font-weight: 500;
    overflow-wrap: anywhere;
  }

  .meta {
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 12.5px;
  }
</style>
