<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { count, fill } from "../../lib/training/format.ts";
  import { addPrograms, removeProgram } from "../../lib/training/plans-edit.ts";
  import { readPrograms } from "../../lib/training/programs.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import type { Plan, Program } from "../../lib/training/types.ts";
  import PlanFold from "./PlanFold.svelte";

  let input: HTMLInputElement;
  let message = $state("");

  const plansOf = (ids: string[]) =>
    ids.map((id) => training.s.plans.find((p) => p.id === id)).filter((p): p is Plan => !!p);

  /** Programs come only from a file picked on the phone; none is built into the app. */
  async function load(field: HTMLInputElement): Promise<void> {
    const file = field.files?.[0];
    field.value = "";
    if (!file) return;
    const found = readPrograms(await file.text());
    if (!found) {
      message = t.programs.bad;
      return;
    }
    addPrograms(training.s, found.programs, found.plans);
    message = fill(t.programs.loaded, { names: found.programs.map((p) => p.name).join(", ") });
  }

  function remove(program: Program): void {
    if (window.confirm(fill(t.programs.removeAsk, { name: program.name })))
      removeProgram(training.s, program.id);
  }
</script>

<h2 class="sub-h">{t.programs.title}</h2>
<div class="card">
  <p class="note">{t.programs.lead}</p>
  {#if training.s.programs.length}
    <div class="folds">
      {#each training.s.programs as program (program.id)}
        <details class="fold program" name="programs">
          <summary>
            <span class="what">
              <b>{program.name}</b>
              <span class="note num">
                {fill(t.programs.line, {
                  plans: count(program.plans.length, t.units.plans),
                  weeks: count(program.weeks, t.units.weeks),
                })}
              </span>
            </span>
          </summary>
          <div class="body">
            {#each plansOf(program.plans) as plan (plan.id)}
              <PlanFold {plan} group="program-{program.id}" />
            {/each}
            <button type="button" class="text-btn danger" onclick={() => remove(program)}>
              {t.programs.remove}
            </button>
          </div>
        </details>
      {/each}
    </div>
  {/if}
  <button type="button" class="quiet" onclick={() => input.click()}>{t.programs.load}</button>
  <input
    bind:this={input}
    class="sr-only"
    type="file"
    accept="application/json,.json"
    tabindex="-1"
    aria-hidden="true"
    onchange={(e) => load(e.currentTarget)}
  />
  {#if message}<p class="note" role="status">{message}</p>{/if}
</div>

<style>
  .folds {
    display: grid;
  }

  .program {
    border-top: 1px solid var(--line);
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

  summary {
    padding: 8px 0;
  }

  .body {
    display: grid;
    padding: 0 0 8px 12px;
    border-left: 2px solid var(--line);
  }

  .quiet {
    justify-self: start;
  }
</style>
