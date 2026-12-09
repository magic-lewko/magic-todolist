<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import type { EntryView } from "../../lib/training/entry-view.ts";
  import type { Entry } from "../../lib/training/types.ts";
  import Nudges from "./Nudges.svelte";
  import SetRow from "./SetRow.svelte";

  let { entry, view, ontick }: { entry: Entry; view: EntryView; ontick: (index: number) => void } =
    $props();

  const withPrev = $derived(!!view.last);
</script>

<div class="sets" class:fresh={!withPrev}>
  <div class="labels" aria-hidden="true">
    <span>{t.log.set}</span>
    {#if withPrev}<span>{t.log.previous}</span>{/if}
    <span class="mid">{t.log.kg}</span>
    <span class="mid">{view.timed ? t.log.seconds : t.log.reps}</span>
    <span></span>
  </div>
  {#each entry.sets as set, i (i)}
    <SetRow
      {entry}
      {set}
      index={i}
      hint={view.hints[i] ?? null}
      then={view.last?.sets[i]}
      past={view.past}
      timed={view.timed}
      {withPrev}
      ontick={() => ontick(i)}
    />
    {#if i === view.current}
      <Nudges
        {entry}
        index={i}
        hint={view.hints[i] ?? null}
        kind={view.kind}
        timed={view.timed}
        {withPrev}
      />
    {/if}
  {/each}
</div>

<style>
  .sets {
    --set-cols: 1.4rem minmax(0, 1fr) 4.6rem 3.9rem 44px;
    display: grid;
    gap: 6px;
  }

  .sets.fresh {
    --set-cols: 1.4rem 6rem 5rem 44px;
  }

  .labels {
    display: grid;
    grid-template-columns: var(--set-cols);
    gap: 8px;
    color: var(--ink-3);
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  .mid {
    text-align: center;
  }
</style>
