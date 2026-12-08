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
    padding: 7px 12px;
    border-radius: 10px;
    background: var(--line-2);
    color: var(--ink-2);
    font-size: 13px;
  }

  .sync-bar.warn {
    background: var(--saffron-soft);
    color: var(--saffron-ink);
  }

  button {
    flex: none;
    border: 1px solid currentColor;
    border-radius: 999px;
    padding: 4px 11px;
    background: none;
    font-size: 12.5px;
    font-weight: 600;
  }
</style>
