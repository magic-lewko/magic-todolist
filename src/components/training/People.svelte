<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { fill } from "../../lib/training/format.ts";
  import { training } from "../../lib/training/store.svelte.ts";

  function choose(id: string): void {
    training.s.person = id;
    training.summaryId = null;
  }
</script>

<div class="seg" role="group" aria-label={t.who.title}>
  {#each training.s.people as person, i (person.id)}
    <button
      type="button"
      aria-pressed={training.s.person === person.id}
      onclick={() => choose(person.id)}
    >
      {person.name.trim() || fill(t.who.placeholder, { n: i + 1 })}
      {#if training.s.active[person.id]}
        <span class="run" title={t.who.running}>
          <span class="sr-only">, {t.who.running}</span>
        </span>
      {/if}
    </button>
  {/each}
</div>

<style>
  .run {
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-left: 4px;
    border-radius: 50%;
    background: var(--mine);
    vertical-align: 0.15em;
  }
</style>
