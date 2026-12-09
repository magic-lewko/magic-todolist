<script lang="ts">
  import { allDayChips, hasEnded, nowPercent, TICKS, timelineLanes } from "../lib/timeline.ts";
  import type { IsoDate, Snapshot } from "../lib/types.ts";

  let { snapshot, day, now }: { snapshot: Snapshot; day: IsoDate; now: Date } = $props();

  const lanes = $derived(timelineLanes(snapshot, day));
  const chips = $derived(allDayChips(snapshot, day));
  const at = $derived(nowPercent(now));
  const label = $derived(
    lanes.length === 1 ? "Twój plan dnia, od 6 do 24" : "Plan dnia obojga, od 6 do 24",
  );
</script>

{#if chips.length > 0}
  <div class="allday">
    <span class="allday-lbl">Cały dzień</span>
    <ul aria-label="Cały dzień">
      {#each chips as chip (chip.id)}
        <li class="chip"><i class={chip.who}></i>{chip.title}</li>
      {/each}
    </ul>
  </div>
{/if}

<div class="tl" role="img" aria-label={label} style:--lanes={lanes.length}>
  <div class="dots">
    {#each lanes as lane (lane.person.id)}
      <span class="dot {lane.person.id}"></span>
    {/each}
  </div>
  <div class="lanes">
    {#each lanes as lane (lane.person.id)}
      <div class="lane">
        {#each lane.blocks as block (block.id)}
          <div
            class="blk {block.who}"
            class:ended={hasEnded(block, now)}
            style:left="{block.left}%"
            style:width="{block.width}%"
            title={block.label}
          >
            {block.showTitle ? block.title : ""}
          </div>
        {/each}
      </div>
    {/each}
    <div class="ticks">
      {#each TICKS as tick (tick.hour)}
        <span style:left="{tick.left}%">{tick.hour}</span>
      {/each}
    </div>
    <div class="nowline" style:left="{at}%"></div>
  </div>
</div>

<style>
  .allday {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
  }

  .allday-lbl {
    flex: none;
    color: var(--ink-3);
    font-size: 12.5px;
  }

  .allday ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border-radius: 99px;
    background: var(--surface);
    box-shadow: var(--shadow);
    font: 600 12.5px var(--ui);
  }

  .chip i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--both);
  }

  .tl {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 8px;
    margin-top: 10px;
    padding: 12px 14px 8px;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
  }

  .dots {
    display: grid;
    grid-template-rows: repeat(var(--lanes), 24px);
    row-gap: 6px;
    align-items: center;
  }

  .dot {
    width: 10px;
    height: 10px;
    margin-left: 6px;
    border-radius: 50%;
    background: var(--both);
  }

  .lanes {
    position: relative;
    display: grid;
    grid-template-rows: repeat(var(--lanes), 24px) 16px;
    row-gap: 6px;
  }

  .lane {
    position: relative;
    overflow: hidden;
    border-radius: 8px;
    background: var(--surface-2);
  }

  .blk {
    position: absolute;
    top: 0;
    bottom: 0;
    overflow: hidden;
    padding: 0 7px;
    border-radius: 7px;
    background: var(--both);
    color: var(--both-on);
    font: 600 11.5px/24px var(--ui);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .blk.p1 {
    background: var(--p1);
    color: var(--p1-on);
  }

  .blk.p2 {
    background: var(--p2);
    color: var(--p2-on);
  }

  .blk.ended {
    opacity: 0.45;
  }

  .dot.p1,
  .chip i.p1 {
    background: var(--p1);
  }

  .dot.p2,
  .chip i.p2 {
    background: var(--p2);
  }

  .ticks {
    position: relative;
    color: var(--ink-3);
    font: 500 11px/16px var(--num);
  }

  .ticks span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }

  .ticks span:first-child {
    transform: none;
  }

  .ticks span:last-child {
    transform: translateX(-100%);
  }

  .nowline {
    position: absolute;
    top: -4px;
    width: 2px;
    height: calc(var(--lanes) * 30px + 2px);
    margin-left: -1px;
    border-radius: 2px;
    background: var(--mark);
    pointer-events: none;
  }
</style>
