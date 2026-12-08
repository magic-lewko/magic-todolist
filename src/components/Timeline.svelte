<script lang="ts">
  import { initial } from "../lib/people.ts";
  import { allDayChips, nowPercent, TICKS, timelineLanes } from "../lib/timeline.ts";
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
  <div class="avcol">
    {#each lanes as lane (lane.person.id)}
      <span class="av {lane.person.id}">{initial(lane.person.name)}</span>
    {/each}
  </div>
  <div class="lanes">
    {#each lanes as lane (lane.person.id)}
      <div class="lane">
        {#each lane.blocks as block (block.id)}
          <div
            class="blk {block.who}"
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
    <div class="past" style:width="{at}%"></div>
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
    border: 1px solid var(--line);
    border-radius: 999px;
    background: #fff;
    font-size: 12.5px;
  }

  .chip i {
    width: 9px;
    height: 9px;
    border-radius: 3px;
    background: var(--home);
  }

  .tl {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 8px;
    margin-top: 10px;
    padding: 12px 16px 6px 12px;
    border: 1px solid var(--line-2);
    border-radius: 16px;
    background: #fff;
  }

  .avcol {
    display: grid;
    grid-template-rows: repeat(var(--lanes), 24px);
    row-gap: 6px;
  }

  .av {
    display: inline-grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--home);
    color: #fff;
    font: 600 11px/1 var(--num);
  }

  .lanes {
    position: relative;
    display: grid;
    grid-template-rows: repeat(var(--lanes), 24px) 18px;
    row-gap: 6px;
  }

  .lane {
    position: relative;
    overflow: hidden;
    border-radius: 7px;
    background: var(--porcelain);
  }

  .blk {
    position: absolute;
    top: 0;
    bottom: 0;
    overflow: hidden;
    padding: 0 6px;
    border-radius: 6px;
    background: var(--home);
    color: #fff;
    font-size: 11px;
    line-height: 24px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .blk.p1,
  .av.p1,
  .chip i.p1 {
    background: var(--pine);
  }

  .blk.p2,
  .av.p2,
  .chip i.p2 {
    background: var(--plum);
  }

  .ticks {
    position: relative;
    color: var(--ink-3);
    font: 500 11px/18px var(--num);
  }

  .ticks span {
    position: absolute;
    transform: translateX(-50%);
  }

  .past {
    position: absolute;
    top: 0;
    left: 0;
    height: calc(var(--lanes) * 30px - 6px);
    border-radius: 7px 0 0 7px;
    background: rgb(255 255 255 / 0.5);
    pointer-events: none;
  }

  .nowline {
    position: absolute;
    top: -5px;
    width: 2px;
    height: calc(var(--lanes) * 30px + 4px);
    margin-left: -1px;
    border-radius: 2px;
    background: var(--saffron);
  }

  .nowline::before {
    content: "";
    position: absolute;
    top: -3px;
    left: -3px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--saffron);
  }
</style>
