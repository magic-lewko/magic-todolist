<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { nudged, stepOf } from "../../lib/training/entry-view.ts";
  import { fill, formatKg, NB } from "../../lib/training/format.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import type { Entry, Hint, Kind } from "../../lib/training/types.ts";
  import { setValue } from "../../lib/training/workout.ts";
  import TIcon from "./TIcon.svelte";

  type Field = "kg" | "reps";

  let {
    entry,
    index,
    hint,
    kind,
    timed,
    withPrev,
  }: {
    entry: Entry;
    index: number;
    hint: Hint | null;
    kind: Kind | undefined;
    timed: boolean;
    withPrev: boolean;
  } = $props();

  /** What the field shows: typed, else the proposal, else 0. */
  const shown = (field: Field) => entry.sets[index]?.[field] ?? hint?.[field] ?? 0;

  function nudge(field: Field, by: number): void {
    setValue(training.s, entry.id, index, field, nudged(shown(field), by, field));
  }
</script>

{#snippet pair(field: Field, unit: string)}
  {@const step = stepOf(kind, field)}
  {@const amount = `${formatKg(step)}${NB}${unit}`}
  <div
    class="pair"
    role="group"
    aria-label={fill(field === "kg" ? t.log.setKg : t.log.setReps, { n: index + 1 })}
  >
    <button
      type="button"
      class="step"
      aria-label={fill(t.log.less, { amount })}
      disabled={shown(field) <= 0}
      onclick={() => nudge(field, -step)}
    >
      <TIcon name="minus" />
    </button>
    <button
      type="button"
      class="step"
      aria-label={fill(t.log.more, { amount })}
      onclick={() => nudge(field, step)}
    >
      <TIcon name="plus" />
    </button>
  </div>
{/snippet}

<div class="nudges">
  <span></span>
  {#if withPrev}<span></span>{/if}
  {@render pair("kg", t.units.kg)}
  {@render pair("reps", timed ? t.units.seconds : t.units.reps)}
</div>

<style>
  .nudges {
    display: grid;
    grid-template-columns: var(--set-cols);
    gap: 8px;
    margin: -2px 0 4px;
  }

  .pair {
    display: flex;
    overflow: hidden;
    border-radius: 12px;
    background: var(--surface-2);
  }

  .pair .step {
    flex: 1;
    width: auto;
    min-width: 0;
    height: 40px;
    border-radius: 0;
  }

  .pair .step + .step {
    border-left: 1px solid var(--line);
  }
</style>
