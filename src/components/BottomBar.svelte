<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { hasAddButton, screenLabel } from "../lib/tabs.ts";
  import type { Snapshot } from "../lib/types.ts";
  import AddButton from "./AddButton.svelte";
  import SectionsSheet from "./SectionsSheet.svelte";

  let { snapshot }: { snapshot: Snapshot } = $props();

  let open = $state(false);
</script>

<nav class="bar" aria-label="Sekcje aplikacji">
  <button
    type="button"
    class="where"
    aria-haspopup="dialog"
    aria-expanded={open}
    onclick={() => (open = true)}
  >
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 5h12M2 11h8" />
    </svg>
    {screenLabel(app.tab)}
  </button>
  {#if hasAddButton(app.tab)}<AddButton />{/if}
</nav>
<SectionsSheet {open} {snapshot} onclose={() => (open = false)} />

<style>
  .bar {
    position: fixed;
    left: max(20px, calc(50% - 240px + 20px));
    right: max(20px, calc(50% - 240px + 20px));
    bottom: max(22px, calc(env(safe-area-inset-bottom) + 8px));
    z-index: 10;
    display: flex;
    justify-content: space-between;
    align-items: center;
    pointer-events: none;
  }

  .bar > :global(*) {
    pointer-events: auto;
  }

  .where {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    height: 46px;
    padding: 0 18px 0 16px;
    border: 0;
    border-radius: 23px;
    background: var(--surface-2);
    color: var(--ink);
    font-weight: 600;
    font-size: 15px;
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }
</style>
