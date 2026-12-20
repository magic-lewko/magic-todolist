<script lang="ts">
  import TodayRow from "../components/TodayRow.svelte";
  import { app } from "../lib/app.svelte.ts";
  import { assistantCount, assistantSummary } from "../lib/assistant.ts";
  import { longDate, today } from "../lib/dates.ts";
  import { todayRows } from "../lib/day-view.ts";
  import { shopSubtitle } from "../lib/shop.ts";
  import { itemsToBuy } from "../lib/summary.ts";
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
  const toBuy = $derived(itemsToBuy(snapshot));
  const helper = $derived(assistantCount(snapshot.tasks));

  /** The tile "Asystent" opens Zadania on "Czekam na" (T18). */
  function openAssistant(): void {
    app.taskFilter = "waiting";
    location.hash = hashFor("zadania");
  }
</script>

<header class="screen-header">
  <p class="kicker">{longDate(day)}</p>
  <h1>Dziś</h1>
</header>

<div class="now">
  <button
    type="button"
    class="say me"
    aria-label="{say.me} Zmień status"
    onclick={() => (app.sheet = { kind: "status" })}
  >
    <i class="dot mine" aria-hidden="true"></i><span>{say.me}</span>
    <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
  </button>
  {#if say.other}
    <p class="say other"><i class="dot other" aria-hidden="true"></i><span>{say.other}</span></p>
  {/if}
  {#if say.together}
    <p class="say other"><i class="dot both" aria-hidden="true"></i><span>{say.together}</span></p>
  {/if}
</div>

<div class="sec">
  <h2 id="today-list">Do zrobienia</h2>
  <span class="count">{rows.length}</span>
</div>
{#if rows.length === 0}
  <p class="empty-note">Na dziś nic do zrobienia.</p>
{:else}
  <ul class="list" aria-labelledby="today-list">
    {#each rows as row (row.id)}
      <TodayRow {row} />
    {/each}
  </ul>
{/if}

<div class="tiles" class:two={helper.open > 0}>
  {#if helper.open > 0}
    <button type="button" class="tile" onclick={openAssistant}>
      <span>
        <small>
          <svg class="spark" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M10 2.5c.8 5 3.3 7.5 8.3 8.3-5 .8-7.5 3.3-8.3 8.3-.8-5-3.3-7.5-8.3-8.3 5-.8 7.5-3.3 8.3-8.3zM19 14.5c.4 2.2 1.4 3.2 3.5 3.5-2.1.4-3.1 1.4-3.5 3.5-.4-2.1-1.4-3.1-3.5-3.5 2.1-.3 3.1-1.3 3.5-3.5z"
            />
          </svg>
          Asystent
        </small>
        <b>{assistantSummary(helper)}</b>
      </span>
      <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
    </button>
  {/if}
  <a class="tile shop" href={hashFor("zakupy")}>
    <span>
      <small>Zakupy</small>
      <b>{toBuy === 0 ? "Lista jest pusta" : shopSubtitle(toBuy)}</b>
    </span>
    <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
  </a>
</div>

<style>
  .now {
    display: grid;
    gap: 10px;
    padding: 14px 16px;
    border-radius: var(--radius);
    background: var(--surface-2);
  }

  .say {
    display: grid;
    grid-template-columns: 8px 1fr;
    column-gap: 12px;
    margin: 0;
    color: var(--ink-2);
    font-size: 15px;
    line-height: 1.4;
  }

  .say .dot {
    margin-top: 0.55em;
  }

  .say.me {
    grid-template-columns: 8px 1fr 16px;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: 650 17px/1.35 var(--title);
    text-align: left;
  }

  .say.me .chev {
    margin-top: 0.2em;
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

  .tiles {
    display: grid;
    gap: 10px;
    margin-top: 26px;
  }

  .tiles.two {
    grid-template-columns: 1fr 1fr;
  }

  button.tile {
    width: 100%;
    border: 0;
    text-align: left;
  }

  .tiles small {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--ink-3);
    font-size: 13px;
    font-weight: 600;
  }

  .tiles b {
    font: 700 18px/1.3 var(--title);
  }

  .spark {
    width: 14px;
    height: 14px;
    fill: var(--ink-2);
  }
</style>
