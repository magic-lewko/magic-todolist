<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { fill } from "../../lib/training/format.ts";
  import { followProgram, shiftWeek } from "../../lib/training/plans-edit.ts";
  import type { StartView } from "../../lib/training/start-view.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import TIcon from "./TIcon.svelte";

  let { view }: { view: StartView } = $props();

  const weekText = $derived(
    view.program && view.place
      ? fill(t.log.week, { week: view.place.week + 1, weeks: view.program.weeks }) +
          (view.place.light ? ` · ${t.log.lightWeek}` : "")
      : "",
  );
</script>

<div class="card">
  <label class="field">
    <span class="lbl">{t.log.program}</span>
    <select
      class="in"
      value={view.program?.id ?? ""}
      onchange={(e) => followProgram(training.s, e.currentTarget.value || null, Date.now())}
    >
      <option value="">{t.log.noProgram}</option>
      {#each training.s.programs as program (program.id)}
        <option value={program.id}>{program.name}</option>
      {/each}
    </select>
  </label>
  {#if weekText}
    <div class="week" role="group" aria-label={t.log.program}>
      <button
        type="button"
        class="step"
        aria-label={t.log.weekBack}
        onclick={() => shiftWeek(training.s, -1)}
      >
        <TIcon name="minus" />
      </button>
      <span class="num" aria-live="polite">{weekText}</span>
      <button
        type="button"
        class="step"
        aria-label={t.log.weekOn}
        onclick={() => shiftWeek(training.s, 1)}
      >
        <TIcon name="plus" />
      </button>
    </div>
  {/if}
</div>

<style>
  .week {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-radius: 14px;
    background: var(--surface-2);
  }

  .week span {
    font-size: 15px;
    font-weight: 600;
  }
</style>
