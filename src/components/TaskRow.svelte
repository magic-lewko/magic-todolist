<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { dayLabel } from "../lib/dates.ts";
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
    /** My id: in the "Tylko ja" mode every checkbox has my colour. */
    me?: PersonId;
  } = $props();

  const late = $derived(task.due !== null && task.due < today && !task.done);
  const due = $derived.by(() => {
    if (task.due === null) return "bez terminu";
    const label = dayLabel(task.due, today);
    return late ? `zaległe, ${label}` : `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
  });
  const ownerLabel = $derived(
    task.who === "both" ? "Razem" : (people.find((person) => person.id === task.who)?.name ?? "?"),
  );
</script>

<li class="row" class:done={task.done}>
  <button
    type="button"
    class="chk {solo ? me : task.who}"
    role="checkbox"
    aria-checked={task.done}
    aria-label={task.title}
    title={solo ? undefined : ownerLabel}
    onclick={ontoggle}
  >
    {#if task.done}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    {/if}
  </button>
  <div class="t">
    <button type="button" class="open" onclick={() => (app.sheet = { kind: "task", id: task.id })}>
      {task.title}
    </button>
    <small class="meta">
      <span class:late>{due}</span>
      {#if task.time}<span>{task.time}</span>{/if}
      {#if task.inCalendar}<span>w kalendarzu</span>{/if}
    </small>
  </div>
</li>

<style>
  .row {
    display: grid;
    grid-template-columns: 22px 1fr;
    column-gap: 14px;
    align-items: start;
    padding: 8px 0;
  }

  .t {
    position: relative;
    min-width: 0;
  }

  .open {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    font-size: 16px;
    line-height: 1.35;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .open::after {
    position: absolute;
    inset: -8px 0;
    content: "";
  }

  .open:focus-visible {
    outline: none;
  }

  .open:focus-visible::after {
    border-radius: 8px;
    outline: 2px solid var(--focus);
  }

  .done .open {
    color: var(--ink-3);
    text-decoration: line-through;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 6px;
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 13px;
  }

  .meta > span + span::before {
    content: "·";
    margin-right: 6px;
  }

  .late {
    color: var(--danger);
  }

  .chk {
    --pc: var(--both);
    position: relative;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    padding: 0;
    border: 2px solid var(--pc);
    border-radius: 50%;
    background: transparent;
    color: var(--surface);
  }

  .chk::after {
    content: "";
    position: absolute;
    inset: -11px;
  }

  .chk.p1 {
    --pc: var(--p1);
  }

  .chk.p2 {
    --pc: var(--p2);
  }

  .done .chk {
    border-color: var(--ink-3);
    background: var(--ink-3);
  }

  .chk svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
