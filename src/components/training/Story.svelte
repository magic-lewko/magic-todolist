<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { aheadOf, ruleText, type EntryView } from "../../lib/training/entry-view.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { dayText, stepText } from "../../lib/training/text.ts";
  import type { Entry } from "../../lib/training/types.ts";
  import WeeksTable from "./WeeksTable.svelte";

  let { entry, view }: { entry: Entry; view: EntryView } = $props();

  const ahead = $derived(aheadOf(entry, view.last?.sets, view.kind));
  const weeks = $derived.by(() => {
    const plan = training.s.plans.find((p) => p.id === training.active?.plan);
    return plan?.items.find((i) => i.exercise === entry.exercise)?.weeks;
  });
  const recent = $derived(view.past.slice(-5).reverse());

  /** The chart is in Postępy; it opens at the top. */
  function showChart(): void {
    training.chart = entry.exercise;
    training.setTab("progress");
    window.scrollTo({ top: 0 });
  }
</script>

<details class="fold">
  <summary>{t.log.story}</summary>
  <div class="body">
    <h4>{t.log.progression}</h4>
    <p>{ruleText(entry, view.kind)}</p>
    {#if ahead.length > 1}
      <p class="note">{t.log.steps}</p>
      <ol class="pairs num">
        {#each ahead as sets, i (i)}
          <li class:today={i === 0}>
            <span class="note">{i ? t.log.stepNext : t.log.stepToday}</span>
            <span>{stepText(sets)}</span>
          </li>
        {/each}
      </ol>
    {/if}
    {#if weeks}
      <WeeksTable {weeks} current={training.active?.week} />
    {/if}

    <h4>{t.log.past}</h4>
    {#if recent.length}
      <ol class="pairs num">
        {#each recent as p (p.session.id)}
          <li>
            <span class="note">{dayText(p.date)}</span>
            <span>{stepText(p.sets, view.timed)}</span>
          </li>
        {/each}
      </ol>
      <button type="button" class="text-btn" onclick={showChart}>{t.log.chart}</button>
    {:else}
      <p class="note">{t.log.pastNone}</p>
    {/if}
  </div>
</details>

<style>
  .body {
    display: grid;
    gap: 8px;
    padding: 0 0 10px;
    font-size: 14px;
  }

  h4 {
    margin-top: 6px;
    color: var(--ink-2);
    font: 650 13.5px var(--ui);
  }

  h4:first-child {
    margin-top: 0;
  }

  .pairs {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 2px 14px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .pairs li {
    display: contents;
  }

  .pairs .note {
    font-size: 14px;
  }

  .today > :last-child {
    font-weight: 700;
  }
</style>
