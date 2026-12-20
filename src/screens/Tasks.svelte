<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import TaskRow from "../components/TaskRow.svelte";
  import { app } from "../lib/app.svelte.ts";
  import { today } from "../lib/dates.ts";
  import { isSolo } from "../lib/people.ts";
  import { filterChips, taskView } from "../lib/tasks.ts";
  import type { Snapshot, Task } from "../lib/types.ts";
  import { tickTask } from "../lib/undoable.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  let showDone = $state(false);

  const day = $derived(today());
  const solo = $derived(isSolo(snapshot.household));
  const chips = $derived(filterChips(snapshot.household));
  const view = $derived(
    taskView(snapshot.tasks, app.taskFilter, snapshot.household, snapshot.me, day),
  );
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
        ontoggle={() => void tickTask(task)}
      />
    {/each}
  </ul>
{/snippet}

<ScreenHeader
  sub={`${view.open} ${app.taskFilter === "waiting" && !solo ? "czeka" : "do zrobienia"}`}
  title="Zadania"
/>
{#if chips.length > 0}
  <div class="seg" role="group" aria-label="Pokaż zadania">
    {#each chips as chip (chip.id)}
      <button
        type="button"
        aria-pressed={app.taskFilter === chip.id}
        onclick={() => (app.taskFilter = chip.id)}
      >
        {chip.label}
      </button>
    {/each}
  </div>
{/if}
{#each view.groups as group, index (group.name)}
  <section aria-labelledby="{groupId}-{index}">
    <div class="sec">
      <h2 id="{groupId}-{index}">{group.name}</h2>
      <span class="count">{group.tasks.length}</span>
    </div>
    {@render rows(group.tasks, group.name)}
  </section>
{/each}
{#if view.open === 0}
  <p class="empty-note">Nic do zrobienia w tym widoku.</p>
{/if}
{#if view.done.length > 0}
  <button
    type="button"
    class="text-btn more"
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
  .more {
    display: block;
    margin-top: 14px;
  }
</style>
