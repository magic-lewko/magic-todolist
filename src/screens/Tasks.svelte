<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import TaskRow from "../components/TaskRow.svelte";
  import { today } from "../lib/dates.ts";
  import { isSolo } from "../lib/people.ts";
  import { toggle } from "../lib/session.ts";
  import { filterChips, taskView, type TaskFilter } from "../lib/tasks.ts";
  import type { Snapshot, Task } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  let filter = $state<TaskFilter>("all");
  let showDone = $state(false);

  const day = $derived(today());
  const solo = $derived(isSolo(snapshot.household));
  const chips = $derived(filterChips(snapshot.household, snapshot.me));
  const view = $derived(taskView(snapshot.tasks, filter, snapshot.household, snapshot.me, day));
  const groupId = $props.id();
</script>

{#snippet rows(tasks: Task[], label: string)}
  <ul class="list" aria-label={label}>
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
{/snippet}

<ScreenHeader sub={`${view.open} do zrobienia`} title="Zadania" {snapshot} />
{#if chips.length > 0}
  <div class="chips" role="group" aria-label="Pokaż zadania">
    {#each chips as chip (chip.id)}
      <button
        type="button"
        class="chip"
        aria-pressed={filter === chip.id}
        onclick={() => (filter = chip.id)}
      >
        {chip.label}
      </button>
    {/each}
  </div>
{/if}
{#each view.groups as group, index (group.name)}
  <section class="group" aria-labelledby="{groupId}-{index}">
    <div class="sec-h">
      <h2 id="{groupId}-{index}">{group.name}</h2>
      <span class="cnt">{group.tasks.length}</span>
    </div>
    {@render rows(group.tasks, group.name)}
  </section>
{/each}
{#if view.open === 0}
  <p class="wip empty">Nic do zrobienia w tym widoku.</p>
{/if}
{#if view.done.length > 0}
  <button
    type="button"
    class="more"
    aria-expanded={showDone}
    onclick={() => (showDone = !showDone)}
  >
    {showDone ? "Ukryj zrobione" : "Pokaż zrobione"} ({view.done.length})
  </button>
  {#if showDone}
    {@render rows(view.done, "Zrobione")}
  {/if}
{/if}

<style>
  .chips {
    display: flex;
    gap: 6px;
    margin: 0 -18px 4px;
    padding: 0 18px 4px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .chip {
    flex: none;
    padding: 6px 13px;
    border: 1px solid var(--line);
    border-radius: 99px;
    background: var(--surface);
    color: var(--ink-2);
    font: 600 13.5px var(--ui);
    white-space: nowrap;
  }

  .chip[aria-pressed="true"] {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--on-accent);
  }

  .sec-h {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin: 24px 2px 9px;
  }

  .group:first-of-type .sec-h {
    margin-top: 14px;
  }

  .sec-h h2 {
    margin: 0;
    font: 650 17px/1.2 var(--title);
  }

  .cnt {
    color: var(--ink-3);
    font: 600 14px var(--num);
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
    margin-top: 14px;
    border-radius: var(--radius);
  }

  .more {
    display: block;
    margin: 16px auto 10px;
    border: 0;
    background: none;
    color: var(--ink-2);
    font-size: 14px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
