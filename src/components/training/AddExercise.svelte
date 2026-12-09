<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { allExercises } from "../../lib/training/exercises.ts";
  import { addOwn } from "../../lib/training/plans-edit.ts";
  import { training } from "../../lib/training/store.svelte.ts";

  let { onadd }: { onadd: (exercise: string) => void } = $props();

  const OWN = "+own";
  let choice = $state("");
  let name = $state("");
  const options = $derived(allExercises(training.s.own));
  const ready = $derived(choice === OWN ? !!name.trim() : !!choice);

  /** The select only picks and the button adds, so moving through the list never adds by accident. */
  function add(event: SubmitEvent): void {
    event.preventDefault();
    if (!ready) return;
    onadd(choice === OWN ? addOwn(training.s, name) : choice);
    choice = "";
    name = "";
  }
</script>

<form class="add" onsubmit={add}>
  <label class="field">
    <span class="lbl">{t.add.label}</span>
    <select class="in" bind:value={choice}>
      <option value="">{t.add.pick}</option>
      {#each options as exercise (exercise.id)}
        <option value={exercise.id}>{exercise.name}</option>
      {/each}
      <option value={OWN}>{t.add.own}</option>
    </select>
  </label>
  {#if choice === OWN}
    <label class="field own">
      <span class="lbl">{t.add.ownName}</span>
      <input
        class="in"
        type="text"
        autocomplete="off"
        placeholder={t.add.ownPlaceholder}
        bind:value={name}
      />
    </label>
  {/if}
  <button type="submit" class="quiet" disabled={!ready}>{t.add.button}</button>
</form>

<style>
  .add {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 10px;
  }

  .own {
    grid-column: 1;
  }

  .add button {
    grid-column: 2;
    grid-row: 1;
  }
</style>
