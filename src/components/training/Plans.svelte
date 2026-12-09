<script lang="ts">
  import { tick } from "svelte";
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { fill } from "../../lib/training/format.ts";
  import { addPlan } from "../../lib/training/plans-edit.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import PlanFold from "./PlanFold.svelte";

  const loose = $derived(
    training.s.plans.filter(
      (p) => !training.s.programs.some((program) => program.id === p.program),
    ),
  );

  /** A new plan opens with its name ready to type. */
  async function add(): Promise<void> {
    const id = addPlan(training.s, fill(t.plans.newName, { n: training.s.plans.length + 1 }));
    await tick();
    const fold = document.querySelector<HTMLDetailsElement>(`[data-plan="${id}"]`);
    if (!fold) return;
    fold.open = true;
    fold.querySelector("input")?.select();
  }
</script>

<h2 class="sub-h">{t.plans.title}</h2>
<div class="card">
  {#if loose.length}
    <div class="folds">
      {#each loose as plan (plan.id)}
        <PlanFold {plan} group="plans" />
      {/each}
    </div>
  {/if}
  <button type="button" class="quiet" onclick={add}>{t.plans.add}</button>
</div>

<style>
  .folds {
    display: grid;
    margin-top: -6px;
  }

  .quiet {
    justify-self: start;
  }
</style>
