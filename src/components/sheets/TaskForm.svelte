<script lang="ts">
  import { untrack } from "svelte";
  import { createRow, deleteTask, updateRow } from "../../lib/actions.ts";
  import { app } from "../../lib/app.svelte.ts";
  import { today } from "../../lib/dates.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { hashFor } from "../../lib/tabs.ts";
  import {
    canSave,
    deleteQuestion,
    draftFields,
    draftFromTask,
    newDraft,
    newTaskValues,
    timeOptions,
    WHEN_OPTIONS,
    whoOptions,
    type TaskDraft,
  } from "../../lib/tasks.ts";
  import type { Snapshot, Task } from "../../lib/types.ts";

  let {
    snapshot,
    task,
    initial,
    onDone,
  }: { snapshot: Snapshot; task?: Task; initial?: TaskDraft; onDone: () => void } = $props();

  const day = today();
  const id = $props.id();
  let draft = $state(
    untrack(() => (task ? draftFromTask(task, day) : { ...(initial ?? newDraft(snapshot.me)) })),
  );
  let busy = $state(false);

  const who = $derived(whoOptions(snapshot.household, snapshot.me));

  async function save(current: Task | undefined): Promise<void> {
    if (current) {
      await perform(updateRow("tasks", current, draftFields(draft, day), stamp()));
      return;
    }
    const values = newTaskValues(draft, day, snapshot.me, new Date());
    await perform(createRow("tasks", rowId("t"), values, stamp()));
    if (app.tab !== "zadania") location.hash = hashFor("zadania");
  }

  async function once(work: () => Promise<void>): Promise<void> {
    busy = true;
    try {
      await work();
      onDone();
    } finally {
      busy = false;
    }
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (busy || !canSave(draft)) return;
    void once(() => save(task));
  }

  function remove(): void {
    const current = task;
    if (!current || busy || !window.confirm(deleteQuestion(current))) return;
    void once(() => perform(deleteTask(current, stamp())));
  }
</script>

<form class:edit={task !== undefined} onsubmit={submit}>
  <label class="field">
    <span class="lbl">Co trzeba zrobić?</span>
    <input
      bind:value={draft.title}
      placeholder="np. Odebrać garnitur z pralni"
      autocomplete="off"
      enterkeyhint="done"
    />
  </label>
  {#if who.length > 0}
    <div class="field">
      <span class="lbl" id="{id}-who">Dla kogo</span>
      <div class="seg" role="group" aria-labelledby="{id}-who">
        {#each who as option (option.id)}
          <button
            type="button"
            aria-pressed={draft.who === option.id}
            onclick={() => (draft.who = option.id)}
          >
            {option.label}
          </button>
        {/each}
      </div>
    </div>
  {/if}
  <div class="field">
    <span class="lbl" id="{id}-when">Kiedy</span>
    <div class="seg" role="group" aria-labelledby="{id}-when">
      {#each WHEN_OPTIONS as option (option.id)}
        <button
          type="button"
          aria-pressed={draft.when === option.id}
          onclick={() => (draft.when = option.id)}
        >
          {option.label}
        </button>
      {/each}
    </div>
  </div>
  {#if draft.when === "other"}
    <label class="field">
      <span class="lbl">Dzień</span>
      <input type="date" bind:value={draft.day} required />
    </label>
  {/if}
  {#if draft.when !== "none"}
    <label class="field">
      <span class="lbl">Godzina</span>
      <select bind:value={draft.time}>
        <option value="">Bez godziny</option>
        {#each timeOptions(draft.time) as time (time)}
          <option value={time}>{time}</option>
        {/each}
      </select>
    </label>
    {#if draft.time !== ""}
      <label class="tog">
        <input type="checkbox" bind:checked={draft.inCalendar} />
        Dodaj też do Kalendarza Google
      </label>
    {/if}
  {/if}
  <button class="btn" type="submit" disabled={busy || !canSave(draft)}>
    {task ? "Zapisz" : "Dodaj zadanie"}
  </button>
</form>
{#if task}
  <button class="btn-danger" type="button" disabled={busy} onclick={remove}>Usuń</button>
{/if}

<style>
  .edit {
    margin-top: 14px;
  }

  .field .seg {
    margin: 0;
  }

  .tog {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 14px;
    font-size: 14px;
  }

  .tog input {
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    padding: 0;
    accent-color: var(--mine);
  }
</style>
