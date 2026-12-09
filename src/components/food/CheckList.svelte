<script lang="ts">
  import { buyText, type Line } from "../../lib/food/amounts.ts";

  let {
    lines,
    label,
    ticked,
    ontoggle,
  }: {
    lines: Line[];
    label: string;
    ticked: (line: Line) => boolean;
    ontoggle: (line: Line) => void;
  } = $props();
</script>

<ul class="rows" aria-label={label}>
  {#each lines as line (line.id)}
    {@const on = ticked(line)}
    <li class="item" class:done={on}>
      <button
        type="button"
        class="ck"
        role="checkbox"
        aria-checked={on}
        aria-label={line.food.name}
        onclick={() => ontoggle(line)}
      >
        {#if on}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        {/if}
      </button>
      <span class="name">{line.food.name}</span>
      <span class="qty num">{buyText(line.food, line.grams)}</span>
    </li>
  {/each}
</ul>

<style>
  .item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 6px 0;
  }

  .name {
    flex: 1;
    min-width: 0;
    font-size: 14.5px;
    line-height: 1.3;
  }

  .done .name {
    color: var(--ink-3);
    text-decoration: line-through;
  }

  .qty {
    flex: none;
    max-width: 40%;
    color: var(--ink-2);
    font-size: 14px;
    text-align: right;
  }

  .ck {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 2px solid var(--ink-3);
    border-radius: 50%;
    background: transparent;
    color: var(--surface);
  }

  .ck::after {
    content: "";
    position: absolute;
    inset: -10px;
  }

  .ck[aria-checked="true"] {
    background: var(--ink-3);
  }

  .ck svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
