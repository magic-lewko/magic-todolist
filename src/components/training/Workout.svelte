<script lang="ts">
  import { REST_CHOICES } from "../../lib/training/data/exercises.ts";
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { count, fill } from "../../lib/training/format.ts";
  import { rest } from "../../lib/training/rest.svelte.ts";
  import { history } from "../../lib/training/stats.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { timeText } from "../../lib/training/text.ts";
  import type { Session } from "../../lib/training/types.ts";
  import { addEntry, discardSession, finishSession } from "../../lib/training/workout.ts";
  import AddExercise from "./AddExercise.svelte";
  import EntryCard from "./EntryCard.svelte";

  let { active }: { active: Session } = $props();

  const restId = $props.id();
  const sets = $derived(active.entries.flatMap((e) => e.sets));
  const done = $derived(sets.filter((s) => s.done).length);
  const restFree = $derived(active.entries.some((e) => !e.target?.rest));
  const firstTime = $derived(!training.s.sessions.some((s) => s.person === training.s.person));

  function add(exercise: string): void {
    const last = history(training.s.sessions, training.s.person, exercise).at(-1);
    addEntry(training.s, exercise, last?.sets.length ?? 3);
  }

  function finish(): void {
    const session = finishSession(training.s, Date.now());
    if (session) training.summaryId = session.id;
    else if (window.confirm(t.log.nothingDone)) discardSession(training.s);
    else return;
    rest.stop();
    window.scrollTo({ top: 0 });
  }

  function discard(): void {
    if (!window.confirm(t.log.discardAsk)) return;
    discardSession(training.s);
    rest.stop();
  }
</script>

<div class="card head">
  <h2 class="card-title">{active.name}</h2>
  <p class="note num">
    {fill(t.log.since, { time: timeText(active.start) })} · {fill(t.log.progress, {
      done,
      all: count(sets.length, t.units.sets),
    })}
  </p>
</div>

{#if restFree}
  <div class="rest-pick">
    <span class="lbl" id={restId}>{t.log.rest}</span>
    <div class="seg" role="group" aria-labelledby={restId}>
      {#each REST_CHOICES as choice (choice.seconds)}
        <button
          type="button"
          aria-pressed={training.s.rest === choice.seconds}
          onclick={() => (training.s.rest = choice.seconds)}
        >
          {choice.label}
        </button>
      {/each}
    </div>
  </div>
{/if}
{#if firstTime}
  <p class="plan-note">{t.log.hint}</p>
{/if}

{#each active.entries as entry (entry.id)}
  <EntryCard {entry} />
{/each}

<div class="card">
  <AddExercise onadd={add} />
</div>

<div class="end">
  <button type="button" class="act wide" onclick={finish}>{t.log.finish}</button>
  <button type="button" class="text-btn danger" onclick={discard}>{t.log.discard}</button>
</div>

<style>
  .card.head {
    gap: 2px;
  }

  .rest-pick .lbl {
    margin-left: 4px;
  }

  .end {
    display: grid;
    justify-items: center;
    gap: 4px;
    margin-top: 4px;
  }
</style>
