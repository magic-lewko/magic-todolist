<script lang="ts">
  import { untrack } from "svelte";
  import { createRow } from "../../lib/actions.ts";
  import { ASSISTANT, isReady } from "../../lib/assistant.ts";
  import { app } from "../../lib/app.svelte.ts";
  import { editSaver, taskEditFields } from "../../lib/autosave.ts";
  import { today } from "../../lib/dates.ts";
  import { perform, rowId, stamp } from "../../lib/session.ts";
  import { hashFor } from "../../lib/tabs.ts";
  import {
    canSave,
    draftFromTask,
    newDraft,
    newTaskValues,
    timeOptions,
    WHEN_OPTIONS,
    whoOptions,
    type TaskDraft,
  } from "../../lib/tasks.ts";
  import type { Snapshot, Task } from "../../lib/types.ts";
  import { removeTask } from "../../lib/undoable.ts";
  import AssistantResult from "./AssistantResult.svelte";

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
  let removed = false;

  const who = $derived(whoOptions(snapshot.household, snapshot.me));
  const opened = untrack(() => task);
  const saver = opened && editSaver("tasks", opened);

  /** Editing saves itself when the app hides and when the sheet closes (T17). */
  function saveEdit(): void {
    if (removed || !opened || !saver) return;
    if (!app.snapshot?.tasks.some((row) => row.id === opened.id)) return;
    const fields = taskEditFields(draft, opened, day);
    if (fields) void perform(saver.save(fields, stamp()));
  }

  $effect(() => {
    if (!saver) return;
    const onHide = () => document.visibilityState === "hidden" && saveEdit();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      saveEdit();
    };
  });

  async function add(): Promise<void> {
    busy = true;
    try {
      const values = newTaskValues(draft, day, snapshot.me, new Date());
      await perform(createRow("tasks", rowId("t"), values, stamp()));
      onDone();
      if (app.tab !== "zadania") location.hash = hashFor("zadania");
    } finally {
      busy = false;
    }
  }

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    if (task) onDone();
    else if (!busy && canSave(draft)) void add();
  }

  function remove(current: Task): void {
    removed = true;
    onDone();
    void removeTask(current);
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
  {#if task && (task.who === ASSISTANT || isReady(task))}
    <AssistantResult {task} />
  {/if}
  {#if draft.when !== "none" && draft.who !== ASSISTANT}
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
  {#if !task}
    <button class="btn" type="submit" disabled={busy || !canSave(draft)}>Dodaj zadanie</button>
  {/if}
</form>
{#if task}
  {@const current = task}
  <button class="btn-danger" type="button" onclick={() => remove(current)}>Usuń zadanie</button>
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
    min-height: 0;
    height: 20px;
    margin: 0;
    padding: 0;
    accent-color: var(--mine);
  }

  .edit + .btn-danger {
    margin-top: 18px;
  }
</style>
