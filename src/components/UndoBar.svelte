<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { takeUndo } from "../lib/undo.svelte.ts";
</script>

<div class="slot" aria-live="polite">
  {#if app.undo}
    <div class="undo">
      <span class="text">{app.undo.text}</span>
      <button type="button" onclick={takeUndo}>Cofnij</button>
    </div>
  {/if}
</div>

<style>
  .slot {
    position: fixed;
    left: max(16px, calc(50% - 240px + 16px));
    right: max(86px, calc(50% - 240px + 86px));
    bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 20px);
    z-index: 11;
    pointer-events: none;
  }

  .undo {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 4px 6px 4px 16px;
    border-radius: 12px;
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: var(--lift);
    pointer-events: auto;
  }

  .text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 14.5px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  button {
    flex: none;
    min-height: 40px;
    padding: 0 12px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font-weight: 700;
    font-size: 14.5px;
  }
</style>
