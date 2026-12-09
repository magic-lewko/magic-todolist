<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { entryView } from "../../lib/training/entry-view.ts";
  import { fill } from "../../lib/training/format.ts";
  import { rest } from "../../lib/training/rest.svelte.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { targetText } from "../../lib/training/text.ts";
  import type { Entry } from "../../lib/training/types.ts";
  import { addSet, removeEntry, removeSet, tickSet } from "../../lib/training/workout.ts";
  import SetTable from "./SetTable.svelte";
  import Story from "./Story.svelte";
  import TIcon from "./TIcon.svelte";

  let { entry }: { entry: Entry } = $props();

  const view = $derived(entryView(training.s, entry));
  const target = $derived(
    entry.target && (entry.target.reps || entry.target.rpe || entry.target.rest)
      ? targetText(entry.target, view.timed, entry.sets.length)
      : "",
  );

  /** A ticked set starts the rest the plan gives, else the one picked; without reps the field asks. */
  function tick(i: number): void {
    if (tickSet(training.s, entry.id, i, view.hints[i] ?? null)) {
      rest.start(entry.target?.rest ?? training.s.rest);
      return;
    }
    const set = entry.sets[i];
    if (!set.done && set.reps === null) document.getElementById(`reps-${entry.id}-${i}`)?.focus();
  }
</script>

<article class="card entry" aria-label={view.name}>
  <div class="head">
    <div class="title">
      <h3>{view.name}</h3>
      {#if target}<p class="note num">{target}</p>{/if}
    </div>
    <button
      type="button"
      class="x"
      aria-label={fill(t.log.removeExercise, { name: view.name })}
      onclick={() => removeEntry(training.s, entry.id)}
    >
      <TIcon name="close" />
    </button>
  </div>
  {#if entry.target?.note}
    <p class="note">{entry.target.note}</p>
  {/if}
  {#if entry.target?.light}
    <p class="plan-note">{t.log.light}</p>
  {:else if view.up}
    <p class="plan-note">{fill(t.log.heavier, { kg: view.up })}</p>
  {/if}
  <Story {entry} {view} />
  <SetTable {entry} {view} ontick={tick} />
  <div class="row-actions">
    <button type="button" class="text-btn" onclick={() => addSet(training.s, entry.id)}>
      {t.log.addSet}
    </button>
    {#if entry.sets.length > 1}
      <button type="button" class="text-btn" onclick={() => removeSet(training.s, entry.id)}>
        {t.log.removeSet}
      </button>
    {/if}
  </div>
</article>

<style>
  .card.entry {
    gap: 8px;
  }

  .head {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-right: -8px;
  }

  .title {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
    padding-top: 2px;
  }

  h3 {
    font: 650 17px/1.25 var(--title);
  }
</style>
