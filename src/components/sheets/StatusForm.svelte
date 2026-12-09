<script lang="ts">
  import { clearStatus, setStatus } from "../../lib/actions.ts";
  import { perform, stamp } from "../../lib/session.ts";
  import { manualStatus, STATUS_OPTIONS, statusUntil } from "../../lib/status.ts";
  import type { Snapshot } from "../../lib/types.ts";

  let { snapshot, onDone }: { snapshot: Snapshot; onDone: () => void } = $props();

  const active = $derived(manualStatus(snapshot, snapshot.me, new Date()) !== null);

  async function choose(label: string): Promise<void> {
    await perform(setStatus(snapshot.me, label, statusUntil(new Date()), stamp()));
    onDone();
  }

  async function backToCalendar(): Promise<void> {
    await perform(clearStatus(snapshot.me, stamp()));
    onDone();
  }
</script>

<p class="lead">Zwykle bierzemy go z kalendarza. Tu możesz go nadpisać na godzinę.</p>
<div class="opts">
  {#each STATUS_OPTIONS as label (label)}
    <button type="button" class="opt" onclick={() => void choose(label)}>{label}</button>
  {/each}
  {#if active}
    <button type="button" class="opt clear" onclick={() => void backToCalendar()}>
      Wróć do statusu z kalendarza
    </button>
  {/if}
</div>

<style>
  .opts {
    display: grid;
    gap: 8px;
  }

  .opt {
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--surface);
    font-size: 15px;
    text-align: left;
  }

  .opt:active {
    background: var(--bg);
  }

  .opt.clear {
    border-style: dashed;
    color: var(--ink-2);
  }
</style>
