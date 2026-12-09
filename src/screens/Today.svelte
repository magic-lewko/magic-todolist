<script lang="ts">
  import ChoreRow from "../components/ChoreRow.svelte";
  import Icon from "../components/Icon.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import StatusCard from "../components/StatusCard.svelte";
  import TaskRow from "../components/TaskRow.svelte";
  import Timeline from "../components/Timeline.svelte";
  import { choresForToday } from "../lib/chores.ts";
  import { longDate, today } from "../lib/dates.ts";
  import { clock, greeting, shopCard, tasksForToday } from "../lib/day-view.ts";
  import { isSolo } from "../lib/people.ts";
  import { toggle } from "../lib/session.ts";
  import { hashFor } from "../lib/tabs.ts";
  import { lanePeople } from "../lib/timeline.ts";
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
  const people = $derived(lanePeople(snapshot));
  const solo = $derived(isSolo(snapshot.household));
  const tasks = $derived(tasksForToday(snapshot, day));
  const chores = $derived(choresForToday(snapshot, day));
  const shop = $derived(shopCard(snapshot));
</script>

<ScreenHeader sub={greeting(now)} title={longDate(day)} {snapshot} />

<div class="sec-h first">
  <h2>Teraz</h2>
  <span class="cnt">{clock(now)}</span>
</div>
<div class="now" class:solo={people.length === 1}>
  {#each people as person (person.id)}
    <StatusCard {snapshot} {person} {now} />
  {/each}
</div>
<Timeline {snapshot} {day} {now} />

<div class="sec-h">
  <h2>Na dziś</h2>
  {#if tasks.length > 0}<span class="cnt">{tasks.length}</span>{/if}
</div>
{#if tasks.length === 0}
  <p class="empty">Na dziś nic. Dodaj zadanie przyciskiem plus.</p>
{:else}
  <ul class="list" aria-label="Na dziś">
    {#each tasks as task (task.id)}
      <TaskRow
        {task}
        today={day}
        people={snapshot.household.people}
        {solo}
        me={snapshot.me}
        ontoggle={() => void toggle(task)}
      />
    {/each}
  </ul>
{/if}

{#if chores.length > 0}
  <div class="sec-h">
    <h2>Obowiązki</h2>
    <span class="cnt">{chores.length}</span>
  </div>
  <ul class="list" aria-label="Obowiązki na dziś">
    {#each chores as chore (chore.id)}
      <ChoreRow {chore} {snapshot} {day} />
    {/each}
  </ul>
{/if}

<div class="sec-h">
  <h2>Zakupy</h2>
</div>
<a class="shopcard" href={hashFor("zakupy")}>
  <span class="txt">
    <b>{shop.title}</b>
    <span>{shop.line}</span>
  </span>
  <Icon name="basket" />
</a>

<style>
  .sec-h {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin: 24px 2px 9px;
  }

  .sec-h.first {
    margin-top: 4px;
  }

  .sec-h h2 {
    margin: 0;
    font: 650 17px/1.2 var(--title);
  }

  .cnt {
    color: var(--ink-3);
    font: 600 14px var(--num);
  }

  .now {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .now.solo {
    grid-template-columns: 1fr;
  }

  .list {
    margin: 0;
    padding: 0;
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
    list-style: none;
  }

  .empty {
    margin: 0;
    padding: 16px;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink-3);
    font-size: 14px;
  }

  .shopcard {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 14px;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
    color: var(--ink);
    text-decoration: none;
  }

  .txt {
    flex: 1;
    min-width: 0;
  }

  .txt b {
    display: block;
    font: 650 15px/1.3 var(--title);
  }

  .txt span {
    display: block;
    overflow: hidden;
    color: var(--ink-3);
    font-size: 13.5px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .shopcard :global(.icon) {
    flex: none;
    width: 24px;
    height: 24px;
    color: var(--ink-2);
  }
</style>
