<script lang="ts">
  import TodayRow from "../components/TodayRow.svelte";
  import { app } from "../lib/app.svelte.ts";
  import { longDate, today } from "../lib/dates.ts";
  import { shopAndBudget, todayRows } from "../lib/day-view.ts";
  import { hashFor } from "../lib/tabs.ts";
  import { todaySentences } from "../lib/today-text.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const MINUTE = 60_000;
  let now = $state(new Date());

  $effect(() => {
    let timer = setTimeout(tick, MINUTE - (Date.now() % MINUTE));
    function tick(): void {
      now = new Date();
      timer = setTimeout(tick, MINUTE - (now.getTime() % MINUTE));
    }
    return () => clearTimeout(timer);
  });

  const day = $derived(today(now));
  const say = $derived(todaySentences(snapshot, now));
  const rows = $derived(todayRows(snapshot, day));
  const quiet = $derived(shopAndBudget(snapshot, day));
</script>

<h1 class="visually-hidden">Dziś</h1>
<p class="date">{longDate(day)}</p>
<button
  type="button"
  class="say me"
  aria-label="{say.me} Zmień status"
  onclick={() => (app.sheet = { kind: "status" })}
>
  <i class="dot mine" aria-hidden="true"></i><span>{say.me}</span>
</button>
{#if say.other}
  <p class="say other"><i class="dot other" aria-hidden="true"></i><span>{say.other}</span></p>
{/if}
{#if say.together}
  <p class="say other"><i class="dot both" aria-hidden="true"></i><span>{say.together}</span></p>
{/if}

<p class="label" id="today-list">Do zrobienia dziś</p>
{#if rows.length === 0}
  <p class="empty">Na dziś nic do zrobienia.</p>
{:else}
  <ul class="list" aria-labelledby="today-list">
    {#each rows as row (`${row.kind}-${row.id}`)}
      <TodayRow {row} {snapshot} {day} />
    {/each}
  </ul>
{/if}

<p class="quiet">
  {#each quiet as part, index (index)}{#if part.tab}<a href={hashFor(part.tab)}>
        {part.text}
      </a>{:else}{part.text}{/if}{/each}
</p>

<style>
  .date {
    margin: 0 0 14px;
    color: var(--ink-3);
    font-size: 14px;
  }

  .say {
    display: grid;
    grid-template-columns: 8px 1fr;
    column-gap: 12px;
    margin: 0 0 8px;
  }

  .say .dot {
    margin-top: 0.62em;
  }

  .say.me {
    width: 100%;
    margin-bottom: 14px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: 600 24px/1.22 var(--title);
    letter-spacing: -0.015em;
    text-align: left;
  }

  .say.other {
    color: var(--ink-2);
    font-size: 16px;
    line-height: 1.4;
  }

  .dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .dot.mine {
    background: var(--mine);
  }

  .dot.other {
    background: var(--other);
  }

  .dot.both {
    background: var(--both);
  }

  .label {
    margin: 24px 0 2px;
    color: var(--ink-3);
    font-size: 13px;
    font-weight: 600;
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .empty {
    margin: 0;
    padding: 8px 0;
    color: var(--ink-3);
    font-size: 16px;
    line-height: 1.35;
  }

  .quiet {
    margin: 18px 0 0;
    color: var(--ink-3);
    font-size: 15px;
    line-height: 1.5;
  }

  .quiet a {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--line);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }
</style>
