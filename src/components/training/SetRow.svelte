<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { fill, formatKg, parseAmount } from "../../lib/training/format.ts";
  import { isRecord } from "../../lib/training/stats.ts";
  import { training } from "../../lib/training/store.svelte.ts";
  import { change, setText } from "../../lib/training/text.ts";
  import type { Done, Entry, Hint, LoggedSet, Past } from "../../lib/training/types.ts";
  import { setValue } from "../../lib/training/workout.ts";
  import TIcon from "./TIcon.svelte";

  let {
    entry,
    set,
    index,
    hint,
    then,
    past,
    timed,
    withPrev,
    ontick,
  }: {
    entry: Entry;
    set: LoggedSet;
    index: number;
    hint: Hint | null;
    then: Done | undefined;
    past: Past[];
    timed: boolean;
    withPrev: boolean;
    ontick: () => void;
  } = $props();

  const now = $derived(set.done ? { kg: set.kg ?? 0, reps: set.reps ?? 0 } : null);
  const diff = $derived(now && then ? change(now, then) : null);
  const record = $derived(now ? isRecord(now, past) : false);
  const n = $derived(index + 1);

  const shown = (value: number | null, field: "kg" | "reps") => {
    if (value === null) return "";
    return field === "kg" ? formatKg(value) : String(value);
  };

  /** Saves a typed value; a wrong or unchanged one would stay typed in, so the field shows the saved one. */
  function commit(field: "kg" | "reps", input: HTMLInputElement): void {
    setValue(training.s, entry.id, index, field, parseAmount(input.value, field === "reps"));
    input.value = shown(entry.sets[index]?.[field] ?? null, field);
  }
</script>

<div class="row" class:done={set.done}>
  <span class="n num">{n}</span>
  {#if withPrev}
    <span class="prev num">{then ? setText(then, false, timed) : "-"}</span>
  {/if}
  <input
    class="cell num"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    enterkeyhint="next"
    aria-label={fill(t.log.setKg, { n })}
    placeholder={shown(hint?.kg ?? null, "kg")}
    value={shown(set.kg, "kg")}
    onchange={(e) => commit("kg", e.currentTarget)}
  />
  <input
    id="reps-{entry.id}-{index}"
    class="cell num"
    type="text"
    inputmode="numeric"
    autocomplete="off"
    enterkeyhint="done"
    aria-label={fill(t.log.setReps, { n })}
    placeholder={shown(hint?.reps ?? null, "reps")}
    value={shown(set.reps, "reps")}
    onchange={(e) => commit("reps", e.currentTarget)}
  />
  <button
    type="button"
    class="check"
    aria-pressed={set.done}
    aria-label={fill(t.log.setDone, { n })}
    onclick={ontick}
  >
    <TIcon name="check" />
  </button>
  {#if now && (diff || record)}
    <p class="change num">
      {#if diff}<span class="tone {diff.tone}">{diff.text}</span>{/if}
      {#if record}<span class="badge">{t.log.record}</span>{/if}
    </p>
  {/if}
</div>

<style>
  .row {
    display: grid;
    grid-template-columns: var(--set-cols);
    align-items: center;
    gap: 6px 8px;
  }

  .n {
    color: var(--ink-3);
    font-size: 15px;
    text-align: center;
  }

  .prev {
    overflow: hidden;
    color: var(--ink-3);
    font-size: 15px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .cell {
    width: 100%;
    min-width: 0;
    height: 44px;
    padding: 0 6px;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--ink);
    font-size: 18px;
    font-weight: 650;
    text-align: center;
  }

  .cell::placeholder {
    color: var(--ink-3);
    font-weight: 400;
    opacity: 1;
  }

  .done .cell {
    background: var(--surface);
  }

  .check {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 2px solid var(--line);
    border-radius: 50%;
    background: var(--surface);
    color: var(--ink-3);
  }

  .check[aria-pressed="true"] {
    border-color: var(--mine);
    background: var(--mine);
    color: var(--mine-on);
  }

  .change {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    grid-column: 2 / -1;
    margin-top: -2px;
    font-size: 13.5px;
  }
</style>
