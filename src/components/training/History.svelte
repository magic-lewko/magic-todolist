<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { isTimed, nameOf } from "../../lib/training/exercises.ts";
  import { fill } from "../../lib/training/format.ts";
  import { sessionsOf, volumeAgainst } from "../../lib/training/sessions-view.ts";
  import { doneSets } from "../../lib/training/stats.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { dayText, sessionLine, setText } from "../../lib/training/text.ts";
  import type { Entry, Session } from "../../lib/training/types.ts";
  import { removeSession } from "../../lib/training/workout.ts";

  const STEP = 5;
  let shown = $state(STEP);
  const mine = $derived(sessionsOf(training.s));

  const setsLine = (entry: Entry) =>
    doneSets(entry.sets)
      .map((s) => setText(s, false, isTimed(entry.exercise, training.s.own)))
      .join(", ");

  function remove(session: Session): void {
    if (window.confirm(fill(t.history.removeAsk, { date: dayText(session.start) })))
      removeSession(training.s, session.id);
  }
</script>

<h2 class="sub-h">{t.history.title}</h2>
{#if !mine.length}
  <p class="empty">{t.history.none}</p>
{:else}
  <ul class="list-card" aria-label={t.history.title}>
    {#each mine.slice(0, shown) as session (session.id)}
      {@const against = volumeAgainst(training.s.sessions, session)}
      <li>
        <details class="fold">
          <summary>
            <span class="what">
              <span class="day num">{dayText(session.start)}</span>
              <b>{session.name}</b>
              <span class="note num">{sessionLine(session)}</span>
            </span>
          </summary>
          <div class="body">
            <ul class="done">
              {#each session.entries as entry (entry.id)}
                <li>
                  <b>{nameOf(entry.exercise, training.s.own)}</b>
                  <span class="note num">{setsLine(entry)}</span>
                </li>
              {/each}
            </ul>
            {#if against}
              <p class="num">
                {t.summary.volume}
                <span class="tone {against.change.tone}">{against.change.text}</span>
                {fill(t.summary.against, { date: dayText(against.date) })}
              </p>
            {/if}
            <button type="button" class="text-btn danger" onclick={() => remove(session)}>
              {t.history.remove}
            </button>
          </div>
        </details>
      </li>
    {/each}
  </ul>
  {#if mine.length > shown}
    <button type="button" class="text-btn" onclick={() => (shown += STEP)}>{t.history.more}</button>
  {/if}
{/if}

<style>
  .list-card > li {
    padding: 0 16px;
    border-top: 1px solid var(--line);
  }

  .list-card > li:first-child {
    border-top: 0;
  }

  summary {
    padding: 10px 0;
  }

  .what {
    display: grid;
    flex: 1;
    gap: 1px;
    min-width: 0;
    color: var(--ink);
    font-weight: 400;
  }

  .day {
    color: var(--ink-2);
    font-size: 13px;
    font-weight: 600;
  }

  .what b {
    font: 650 15.5px/1.3 var(--title);
  }

  .body {
    display: grid;
    gap: 8px;
    padding: 0 0 12px;
    font-size: 14px;
  }

  .done {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .done li {
    display: grid;
  }

  .done b {
    font-weight: 600;
  }
</style>
