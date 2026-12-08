<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import TaskRow from "../components/TaskRow.svelte";
  import { today } from "../lib/dates.ts";
  import { toggle } from "../lib/session.ts";
  import { openTasks, taskList } from "../lib/summary.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const list = $derived(taskList(snapshot));
  const day = $derived(today());
  const solo = $derived(snapshot.household.mode === "solo");
</script>

<ScreenHeader sub={`${openTasks(snapshot)} do zrobienia`} title="Zadania" {snapshot} />
{#if list.length === 0}
  <p class="wip">Nie ma zadań. Dopisz je w arkuszu w zakładce Zadania.</p>
{:else}
  <ul class="list" aria-label="Zadania">
    {#each list as task (task.id)}
      <TaskRow
        {task}
        today={day}
        people={snapshot.household.people}
        {solo}
        ontoggle={() => void toggle(task)}
      />
    {/each}
  </ul>
{/if}

<style>
  .list {
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--line-2);
    border-radius: 16px;
    background: #fff;
    list-style: none;
  }
</style>
