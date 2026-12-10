<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { syncMessage } from "../lib/sync-message.ts";

  const message = $derived(syncMessage(app));
</script>

{#if message}
  <div class="sync-bar" class:warn={message.tone === "warn"} role="status">
    <span>{message.text}</span>
    {#if message.openSettings}
      <button type="button" onclick={() => (app.settingsOpen = true)}>Ustawienia</button>
    {/if}
  </div>
{/if}

<style>
  .sync-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 8px 18px 0;
    color: var(--ink-3);
    font-size: 13px;
  }

  .sync-bar.warn {
    color: var(--ink-2);
  }

  button {
    flex: none;
    min-height: 32px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font-size: 13px;
    font-weight: 600;
  }
</style>
