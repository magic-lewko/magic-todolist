<script lang="ts">
  import { MAX_SETS } from "../../lib/training/data/exercises.ts";
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { isTimed, nameOf } from "../../lib/training/exercises.ts";
  import { count, fill } from "../../lib/training/format.ts";
  import { removePlanItem, setPlanSets } from "../../lib/training/plans-edit.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { setsOverText, targetText } from "../../lib/training/text.ts";
  import type { PlanItem } from "../../lib/training/types.ts";
  import TIcon from "./TIcon.svelte";

  let { planId, item, index }: { planId: string; item: PlanItem; index: number } = $props();

  const name = $derived(nameOf(item.exercise, training.s.own));
  const line = $derived(
    targetText(
      { ...item, rpe: item.weeks ? undefined : item.rpe },
      isTimed(item.exercise, training.s.own),
    ),
  );
  const setSets = (sets: number) => setPlanSets(training.s, planId, index, sets);
</script>

<li class="item">
  <span class="name">
    {name}
    {#if line}<span class="note num">{line}</span>{/if}
  </span>
  {#if item.weeks}
    <span class="note num by-week">{fill(t.plans.byWeek, { sets: setsOverText(item) })}</span>
  {:else}
    <div class="stepper" role="group" aria-label="{name}: {t.plans.sets}">
      <button
        type="button"
        class="step"
        aria-label={t.plans.less}
        disabled={item.sets <= 1}
        onclick={() => setSets(item.sets - 1)}
      >
        <TIcon name="minus" />
      </button>
      <span class="num" aria-live="polite">{count(item.sets, t.units.sets)}</span>
      <button
        type="button"
        class="step"
        aria-label={t.plans.more}
        disabled={item.sets >= MAX_SETS}
        onclick={() => setSets(item.sets + 1)}
      >
        <TIcon name="plus" />
      </button>
    </div>
  {/if}
  <button
    type="button"
    class="x"
    aria-label={fill(t.plans.removeItem, { name })}
    onclick={() => removePlanItem(training.s, planId, index)}
  >
    <TIcon name="close" />
  </button>
</li>

<style>
  .item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 44px;
    align-items: center;
    gap: 6px 8px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
  }

  .item:first-child {
    border-top: 0;
  }

  .name {
    display: grid;
    gap: 1px;
    font-weight: 560;
  }

  .name .note {
    font-size: 12.5px;
    font-weight: 400;
  }

  .stepper {
    display: flex;
    align-items: center;
    border-radius: 12px;
    background: var(--surface-2);
  }

  .stepper span {
    min-width: 4.6rem;
    font-size: 14px;
    text-align: center;
    white-space: nowrap;
  }

  .by-week {
    max-width: 9rem;
  }

  @media (max-width: 400px) {
    .item {
      grid-template-columns: minmax(0, 1fr) 44px;
    }

    .name {
      grid-column: 1 / -1;
    }
  }
</style>
