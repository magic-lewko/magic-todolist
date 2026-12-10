<script lang="ts">
  import ChoreRow from "../components/ChoreRow.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import { choreList, choresSubtitle } from "../lib/chores.ts";
  import { today } from "../lib/dates.ts";
  import { isSolo } from "../lib/people.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const day = today();
  const list = $derived(choreList(snapshot, day));
  const hint = $derived(
    isSolo(snapshot.household)
      ? "Po kliknięciu „Zrobione” termin liczy się od nowa."
      : "Po kliknięciu „Zrobione” kolej przechodzi na drugą osobę, a termin liczy się od nowa.",
  );
</script>

<ScreenHeader sub={choresSubtitle(snapshot, day)} title="Obowiązki" {snapshot} />
{#if list.length === 0}
  <p class="empty">Nie ma obowiązków. Dodaj je przyciskiem plus.</p>
{:else}
  <ul class="list" aria-label="Obowiązki">
    {#each list as chore (chore.id)}
      <ChoreRow {chore} {snapshot} {day} />
    {/each}
  </ul>
{/if}
<p class="hint">{hint}</p>

<style>
  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .empty {
    margin: 0;
    color: var(--ink-3);
    font-size: 15px;
    line-height: 1.5;
  }

  .hint {
    margin: 18px 0 0;
    color: var(--ink-3);
    font-size: 13px;
  }
</style>
