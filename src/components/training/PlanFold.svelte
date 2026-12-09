<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { count, fill } from "../../lib/training/format.ts";
  import { addPlanItem, removePlan } from "../../lib/training/plans-edit.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import type { Plan } from "../../lib/training/types.ts";
  import AddExercise from "./AddExercise.svelte";
  import PlanItemRow from "./PlanItemRow.svelte";

  let { plan, group }: { plan: Plan; group: string } = $props();

  const title = $derived(plan.name.trim() || t.plans.untitled);
  const sets = $derived(plan.items.reduce((n, item) => n + item.sets, 0));

  function remove(): void {
    if (window.confirm(fill(t.plans.removeAsk, { name: title }))) removePlan(training.s, plan.id);
  }
</script>

<details class="fold plan" name={group} data-plan={plan.id}>
  <summary>
    <span class="what">
      <b>{title}</b>
      <span class="note num">
        {count(plan.items.length, t.units.exercises)} · {count(sets, t.units.sets)}
      </span>
    </span>
  </summary>
  <div class="body">
    <label class="field">
      <span class="lbl">{t.plans.name}</span>
      <input class="in" type="text" autocomplete="off" bind:value={plan.name} />
    </label>
    {#if plan.items.length}
      <ol class="items">
        {#each plan.items as item, i (i)}
          <PlanItemRow planId={plan.id} {item} index={i} />
        {/each}
      </ol>
    {:else}
      <p class="note">{t.plans.empty}</p>
    {/if}
    <AddExercise onadd={(exercise) => addPlanItem(training.s, plan.id, exercise)} />
    <button type="button" class="text-btn danger" onclick={remove}>{t.plans.remove}</button>
  </div>
</details>

<style>
  .plan {
    border-top: 1px solid var(--line);
  }

  .plan:first-child {
    border-top: 0;
  }

  summary {
    padding: 8px 0;
  }

  .what {
    display: grid;
    flex: 1;
    gap: 1px;
    min-width: 0;
    color: var(--ink);
    font-weight: 400;
  }

  .what b {
    font: 650 15.5px/1.3 var(--title);
  }

  .body {
    display: grid;
    gap: 12px;
    padding: 4px 0 12px;
  }

  .items {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
