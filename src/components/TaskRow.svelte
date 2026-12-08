<script lang="ts">
  import { dayLabel } from "../lib/dates.ts";
  import type { IsoDate, Person, Task } from "../lib/types.ts";

  let {
    task,
    today,
    people,
    solo,
    ontoggle,
  }: { task: Task; today: IsoDate; people: Person[]; solo: boolean; ontoggle: () => void } =
    $props();

  const late = $derived(task.due !== null && task.due < today && !task.done);
  const due = $derived.by(() => {
    if (task.due === null) return "bez terminu";
    const label = dayLabel(task.due, today);
    return late ? `zaległe, ${label}` : `${label.charAt(0).toUpperCase()}${label.slice(1)}`;
  });
  const owners = $derived(
    task.who === "both" ? people : people.filter((person) => person.id === task.who),
  );
</script>

<li class="row" class:done={task.done}>
  <button
    type="button"
    class="chk {solo ? 'p1' : task.who}"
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
    <b>{task.title}</b>
    <div class="meta">
      <span class:late>{due}</span>
      {#if task.time}<span>{task.time}</span>{/if}
      {#if task.inCalendar}<span>w kalendarzu</span>{/if}
    </div>
  </div>
  {#if !solo}
    <span class="owners" title={owners.map((person) => person.name).join(" i ")}>
      {#each owners as person (person.id)}
        <span class="av {person.id}">{person.name.charAt(0)}</span>
      {/each}
    </span>
  {/if}
</li>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 54px;
    padding: 11px 14px;
    border-top: 1px solid var(--line-2);
  }

  .row:first-child {
    border-top: 0;
  }

  .t {
    flex: 1;
    min-width: 0;
  }

  .t b {
    display: block;
    font-weight: 500;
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
    margin-top: 2px;
    color: var(--ink-3);
    font-size: 12.5px;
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

  .chk {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 2px solid var(--ink-3);
    border-radius: 50%;
    background: #fff;
    color: #fff;
  }

  .chk.p1 {
    border-color: var(--pine);
  }

  .chk.p2 {
    border-color: var(--plum);
  }

  .chk.both {
    border-color: var(--home);
  }

  .chk[aria-checked="true"] {
    border-color: var(--ink-3);
    background: var(--ink-3);
  }

  .chk svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .owners {
    flex: none;
    display: flex;
  }

  .av {
    display: inline-grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--home);
    box-shadow: 0 0 0 2px #fff;
    color: #fff;
    font: 600 11px/1 var(--num);
  }

  .av + .av {
    margin-left: -7px;
  }

  .av.p1 {
    background: var(--pine);
  }

  .av.p2 {
    background: var(--plum);
  }
</style>
