<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { ASSISTANT_NAME, forAssistant } from "../lib/assistant.ts";
  import { taskMeta } from "../lib/tasks.ts";
  import type { IsoDate, Person, PersonId, Task } from "../lib/types.ts";

  let {
    task,
    today,
    people,
    solo,
    ontoggle,
    me = "p1",
  }: {
    task: Task;
    today: IsoDate;
    people: Person[];
    solo: boolean;
    ontoggle: () => void;
    /** My id: in the "Tylko ja" mode every box has my colour. */
    me?: PersonId;
  } = $props();

  const meta = $derived(taskMeta(task, today));
  const assistant = $derived(forAssistant(task));
  const ownerLabel = $derived.by(() => {
    if (assistant) return ASSISTANT_NAME;
    if (task.who === "both") return "Razem";
    return people.find((person) => person.id === task.who)?.name ?? "?";
  });
</script>

<li class="row" class:done={task.done}>
  <button
    type="button"
    class="ck {solo && !assistant ? me : task.who}"
    role="checkbox"
    aria-checked={task.done}
    aria-label={task.title}
    title={solo && !assistant ? undefined : ownerLabel}
    onclick={ontoggle}
  >
    {#if task.done}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    {/if}
  </button>
  <button type="button" class="open" onclick={() => (app.sheet = { kind: "task", id: task.id })}>
    {task.title}
  </button>
  <span class="meta" class:late={meta.late} class:ready={meta.ready}>
    {meta.text}
    {#if task.inCalendar && !task.done}
      <svg class="cal" viewBox="0 0 24 24" role="img" aria-label="w kalendarzu">
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M3.5 10h17M8.5 3v4M15.5 3v4" />
      </svg>
    {/if}
  </span>
</li>

<style>
  .meta {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .meta.ready {
    color: var(--ink);
    font-weight: 650;
  }

  .cal {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
