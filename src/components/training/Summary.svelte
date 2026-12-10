<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { fill } from "../../lib/training/format.ts";
  import { bestLines, volumeAgainst } from "../../lib/training/sessions-view.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { dayText, sessionLine, setText } from "../../lib/training/text.ts";
  import type { Session } from "../../lib/training/types.ts";

  let { session }: { session: Session } = $props();

  const against = $derived(volumeAgainst(training.s.sessions, session));
  const lines = $derived(bestLines(training.s, session));
</script>

<div class="card summary" role="status">
  <h2 class="card-title">{t.summary.title}: {session.name}</h2>
  <p class="note num">{sessionLine(session)}</p>
  {#if against}
    <p>
      {t.summary.volume}
      <span class="tone {against.change.tone} num">{against.change.text}</span>
      {fill(t.summary.against, { date: dayText(against.date) })}
    </p>
  {/if}
  <ul>
    {#each lines as line (line.id)}
      <li>
        <span class="name">{line.name}</span>
        <span class="num set">{setText(line.top, true, line.timed)}</span>
        {#if line.diff}<span class="tone {line.diff.tone} num">{line.diff.text}</span>{/if}
        {#if line.record}<span class="badge">{t.log.record}</span>{/if}
      </li>
    {/each}
  </ul>
  <button type="button" class="quiet" onclick={() => (training.summaryId = null)}>
    {t.summary.close}
  </button>
</div>

<style>
  .card.summary {
    gap: 8px;
    border-top: 2px solid var(--mine);
  }

  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 10px;
    padding: 8px 0;
    border-top: 1px solid var(--line);
  }

  .name {
    flex-basis: 100%;
  }

  .set {
    font-weight: 650;
  }

  .quiet {
    justify-self: start;
  }
</style>
