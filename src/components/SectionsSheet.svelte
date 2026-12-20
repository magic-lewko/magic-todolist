<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { hashFor, MORE_SCREENS } from "../lib/tabs.ts";
  import BottomSheet from "./BottomSheet.svelte";
  import Icon from "./Icon.svelte";

  let { open, onclose }: { open: boolean; onclose: () => void } = $props();

  function settings(): void {
    onclose();
    app.settingsOpen = true;
  }
</script>

<BottomSheet {open} title="Więcej" {onclose}>
  <nav class="more" aria-label="Więcej">
    {#each MORE_SCREENS as screen (screen.id)}
      <a
        href={hashFor(screen.id)}
        aria-current={app.tab === screen.id ? "page" : undefined}
        onclick={onclose}
      >
        <Icon name={screen.icon} />
        <span class="name">{screen.label}</span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </a>
    {/each}
    <button type="button" onclick={settings}>
      <Icon name="gear" />
      <span class="name">Ustawienia</span>
      <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
    </button>
  </nav>
</BottomSheet>

<style>
  .more {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--surface-2);
  }

  a,
  button {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 54px;
    padding: 0 16px;
    border: 0;
    background: none;
    color: var(--ink);
    font: 600 16px var(--ui);
    text-align: left;
    text-decoration: none;
  }

  a + a,
  a + button {
    border-top: 1px solid var(--line);
  }

  .name {
    flex: 1;
  }

  [aria-current="page"] .name::after {
    content: "";
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-left: 10px;
    border-radius: 50%;
    background: var(--ink);
    vertical-align: middle;
  }

  .more :global(.icon) {
    color: var(--ink-2);
  }
</style>
