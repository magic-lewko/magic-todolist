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
    padding: 5px 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink-2);
    font: 14px var(--ui);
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
    gap: 8px;
    margin: 22px 0 0;
    color: var(--ink-3);
    font: 600 13px/1.5 var(--ui);
  }

  .sec-h h2 {
    margin: 0;
    font: inherit;
  }

  .cnt {
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .empty {
    margin-top: 18px;
  }

  .more {
    display: block;
    margin: 18px 0 6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink-3);
    font-size: 15px;
    text-decoration: underline;
    text-decoration-color: var(--line);
    text-underline-offset: 3px;
  }
</style>
