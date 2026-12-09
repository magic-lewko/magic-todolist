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
  const chip = $derived(task.who === me ? "Ty" : ownerLabel);
</script>

<li class="row" class:done={task.done}>
  <button
    type="button"
    class="chk {solo ? me : task.who}"
    role="checkbox"
    aria-checked={task.done}
    aria-label={task.title}
    onclick={ontoggle}
  >
    {#if task.done}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    {/if}
  </button>
  <div class="t">
    <button type="button" class="open" onclick={() => (app.sheet = { kind: "task", id: task.id })}>
      <b>{task.title}</b>
    </button>
    <div class="meta">
      {#if !solo}
        <i class="who {task.who}" role="img" aria-label={ownerLabel} title={ownerLabel}>{chip}</i>
      {/if}
      <span class:late>{due}</span>
      {#if task.time}<span>{task.time}</span>{/if}
      {#if task.inCalendar}<span>w kalendarzu</span>{/if}
    </div>
  </div>
</li>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 10px 14px;
    border-top: 1px solid var(--line);
  }

  .row:first-child {
    border-top: 0;
  }

  .t {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .open {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
  }

  .open::after {
    position: absolute;
    inset: -10px 0;
    content: "";
  }

  .open:focus-visible {
    outline: none;
  }

  .open:focus-visible::after {
    border-radius: 8px;
    outline: 2px solid var(--focus);
  }

  .t b {
    display: block;
    font-weight: 560;
    font-size: 15px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .done .t b {
    color: var(--ink-3);
    text-decoration: line-through;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px 0;
    margin-top: 3px;
    color: var(--ink-3);
    font-size: 13px;
    line-height: 1.35;
  }

  .meta > span + span {
    margin-left: 8px;
    padding-left: 8px;
    border-left: 1px solid var(--line);
  }

  .late {
    color: var(--danger);
    font-weight: 600;
  }

  .who {
    margin-right: 7px;
    padding: 3px 7px;
    border-radius: 99px;
    background: var(--both-soft);
    color: var(--both-ink);
    font: normal 650 11px/1 var(--ui);
  }

  .who.p1 {
    background: var(--p1-soft);
    color: var(--p1-ink);
  }

  .who.p2 {
    background: var(--p2-soft);
    color: var(--p2-ink);
  }

  .chk {
    --pc: var(--both);
    --pc-on: var(--both-on);
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 2px solid var(--pc);
    border-radius: 50%;
    background: transparent;
    color: var(--pc-on);
  }

  .chk.p1 {
    --pc: var(--p1);
    --pc-on: var(--p1-on);
  }

  .chk.p2 {
    --pc: var(--p2);
    --pc-on: var(--p2-on);
  }

  .chk[aria-checked="true"] {
    background: var(--pc);
  }

  .chk svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
