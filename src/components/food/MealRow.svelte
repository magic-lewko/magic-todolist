<script lang="ts">
  import type { Snippet } from "svelte";
  import { texts } from "../../lib/food/data/texts.ts";

  let {
    kind,
    name,
    current,
    options,
    swapLabel,
    onswap,
    how = "",
    recipe,
  }: {
    kind: string;
    name: string;
    current: string;
    options: { id: string; name: string }[];
    swapLabel: string;
    onswap: (id: string) => void;
    how?: string;
    recipe?: Snippet;
  } = $props();
</script>

<li class="meal">
  <p class="kind">{kind}</p>
  <h3 class="dish">{name}</h3>
  {#if options.length > 1}
    <label class="mini">
      {swapLabel}
      <select
        aria-label="{swapLabel}: {name}"
        value={current}
        onchange={(event) => onswap(event.currentTarget.value)}
      >
        {#each options as option (option.id)}
          <option value={option.id}>{option.name}</option>
        {/each}
      </select>
    </label>
  {/if}
  {#if recipe}
    <details class="fold">
      <summary>{texts.menu.recipe}</summary>
      <div class="recipe">{@render recipe()}</div>
    </details>
  {:else if how}
    <p class="note">{how}</p>
  {/if}
</li>

<style>
  .meal {
    display: grid;
    gap: 6px;
    padding: 12px 0;
  }

  .meal:first-child {
    padding-top: 0;
  }

  .kind {
    color: var(--ink-3);
    font: 600 12px/1.3 var(--ui);
  }

  .dish {
    margin: 0;
    color: var(--ink);
    font: 600 15.5px/1.3 var(--title);
  }

  .recipe {
    display: grid;
    gap: 10px;
  }
</style>
