<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { isTimed, nameOf } from "../../lib/training/exercises.ts";
  import { count, fill } from "../../lib/training/format.ts";
  import { heaviestApart, metricsFor, progressRows } from "../../lib/training/sessions-view.ts";
  import { doneExercises, history, metricValue, records } from "../../lib/training/stats.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { dayText, metricText, setText } from "../../lib/training/text.ts";
  import type { Metric } from "../../lib/training/types.ts";
  import Chart from "./Chart.svelte";
  import ProgressTable from "./ProgressTable.svelte";

  const done = $derived(doneExercises(training.s.sessions, training.s.person));
  const exercise = $derived(done.includes(training.chart) ? training.chart : (done[0] ?? ""));
  const timed = $derived(isTimed(exercise, training.s.own));
  const past = $derived(exercise ? history(training.s.sessions, training.s.person, exercise) : []);
  const metrics = $derived(metricsFor(past));

  let chosen = $state<Metric>("strength");
  const metric = $derived(metrics.includes(chosen) ? chosen : metrics[0]);
  const points = $derived(past.map((p) => ({ date: p.date, value: metricValue(metric, p.sets) })));
  const recs = $derived(records(past));
  const label = $derived(
    fill(t.progress.chart, {
      metric: t.progress.metrics[metric],
      count: count(points.length, t.units.workouts),
    }),
  );
</script>

{#if !done.length}
  <p class="empty">{t.progress.none}</p>
{:else}
  <div class="card">
    <label class="field">
      <span class="lbl">{t.progress.exercise}</span>
      <select
        class="in"
        value={exercise}
        onchange={(e) => (training.chart = e.currentTarget.value)}
      >
        {#each done as id (id)}
          <option value={id}>{nameOf(id, training.s.own)}</option>
        {/each}
      </select>
    </label>

    <div class="seg" role="group" aria-label={t.progress.title}>
      {#each metrics as m (m)}
        <button type="button" aria-pressed={metric === m} onclick={() => (chosen = m)}>
          {t.progress.metrics[m]}
        </button>
      {/each}
    </div>

    <Chart
      {points}
      {label}
      format={(value) => metricText(metric, value)}
      day={(ms) => dayText(ms)}
    />
    <p class="note">{t.progress.notes[metric]}</p>

    <dl class="records">
      {#if heaviestApart(past) && recs.heaviest}
        <div>
          <dt>{t.progress.heaviest}</dt>
          <dd>
            <span class="num strong">{setText(recs.heaviest.set, true, timed)}</span>
            <span class="note num">{dayText(recs.heaviest.date)}</span>
          </dd>
        </div>
      {/if}
      {#if recs.strongest}
        <div>
          <dt>{t.progress.strongest}</dt>
          <dd>
            <span class="num strong">{setText(recs.strongest.set, true, timed)}</span>
            <span class="note num">{dayText(recs.strongest.date)}</span>
          </dd>
        </div>
      {/if}
    </dl>
  </div>

  {#key exercise}
    <ProgressTable rows={progressRows(past)} {timed} />
  {/key}
{/if}

<style>
  .records {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
    gap: 8px;
    margin: 0;
  }

  .records div {
    display: grid;
    gap: 2px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--surface-2);
  }

  dt {
    color: var(--ink-2);
    font-size: 12.5px;
  }

  dd {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 8px;
    margin: 0;
  }

  .strong {
    font-size: 18px;
    font-weight: 650;
  }
</style>
