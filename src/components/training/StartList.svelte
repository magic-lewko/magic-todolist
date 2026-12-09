<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { count, fill } from "../../lib/training/format.ts";
  import { rest } from "../../lib/training/rest.svelte.ts";
  import { startView, weekFor } from "../../lib/training/start-view.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { dayText } from "../../lib/training/text.ts";
  import type { Plan } from "../../lib/training/types.ts";
  import { startSession } from "../../lib/training/workout.ts";
  import ProgramPick from "./ProgramPick.svelte";

  const view = $derived(startView(training.s));

  function start(plan: Plan | null): void {
    training.summaryId = null;
    rest.stop();
    startSession(training.s, plan, Date.now(), weekFor(view, plan));
  }

  function lineOf(plan: Plan): string {
    if (!plan.items.length) return t.log.noItems;
    const when = view.last.get(plan.id);
    const last = when ? fill(t.log.last, { date: dayText(when) }) : t.log.never;
    return `${count(plan.items.length, t.units.exercises)} · ${last}`;
  }
</script>

{#snippet row(plan: Plan)}
  {@const next = plan.id === view.next}
  <li class="start">
    <div class="text">
      <h3>
        {plan.name.trim() || t.plans.untitled}
        {#if next}<span class="badge next">{t.log.next}</span>{/if}
      </h3>
      <p class="note num">{lineOf(plan)}</p>
    </div>
    <button
      type="button"
      class={next ? "act" : "quiet"}
      disabled={!plan.items.length}
      onclick={() => start(plan)}
    >
      {t.log.start}
    </button>
  </li>
{/snippet}

{#if training.s.programs.length}
  <ProgramPick {view} />
{/if}
<ul class="list-card" aria-label={t.log.plans}>
  {#each view.shown as plan (plan.id)}
    {@render row(plan)}
  {/each}
  <li class="start">
    <div class="text">
      <h3>{t.log.empty}</h3>
      <p class="note">{t.log.emptyLine}</p>
    </div>
    <button type="button" class="quiet" onclick={() => start(null)}>{t.log.start}</button>
  </li>
</ul>
{#if view.others.length}
  <details class="fold">
    <summary>{t.log.other}</summary>
    <ul class="list-card" aria-label={t.log.other}>
      {#each view.others as plan (plan.id)}
        {@render row(plan)}
      {/each}
    </ul>
  </details>
{/if}

<style>
  .start {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px 12px 16px;
    border-top: 1px solid var(--line);
  }

  .start:first-child {
    border-top: 0;
  }

  .text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  h3 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    font: 650 16px/1.3 var(--title);
  }

  .start button {
    flex: none;
  }
</style>
