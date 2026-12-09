<script lang="ts">
  import { kcalRange } from "../../lib/food/day.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import type { Member } from "../../lib/food/model.ts";

  let { member, onset }: { member: Member; onset: (kcal: number) => void } = $props();

  const id = $props.id();

  function typed(input: HTMLInputElement): void {
    onset(input.valueAsNumber);
    input.value = String(member.kcal);
  }
</script>

<div class="field">
  <label class="lbl" for={id}>{texts.who.kcal}</label>
  <div class="stepper">
    <button
      type="button"
      aria-label={texts.who.less}
      disabled={member.kcal <= kcalRange.min}
      onclick={() => onset(member.kcal - kcalRange.step)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
    </button>
    <input
      {id}
      class="num"
      type="number"
      inputmode="numeric"
      min={kcalRange.min}
      max={kcalRange.max}
      step="50"
      value={member.kcal}
      onchange={(event) => typed(event.currentTarget)}
    />
    <button
      type="button"
      aria-label={texts.who.more}
      disabled={member.kcal >= kcalRange.max}
      onclick={() => onset(member.kcal + kcalRange.step)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    </button>
  </div>
</div>

<style>
  .stepper {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    gap: 6px;
  }

  .stepper button {
    display: grid;
    place-items: center;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--ink);
  }

  .stepper button:disabled {
    opacity: 0.35;
  }

  .stepper input {
    text-align: center;
  }
</style>
