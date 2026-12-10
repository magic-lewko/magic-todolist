<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { today } from "../lib/dates.ts";
  import { sectionCounts } from "../lib/section-counts.ts";
  import { hashFor, SCREENS } from "../lib/tabs.ts";
  import type { Snapshot } from "../lib/types.ts";
  import BottomSheet from "./BottomSheet.svelte";

  let { open, snapshot, onclose }: { open: boolean; snapshot: Snapshot; onclose: () => void } =
    $props();

  const counts = $derived(sectionCounts(snapshot, today()));

  function settings(): void {
    onclose();
    app.settingsOpen = true;
  }
</script>

<BottomSheet {open} title="Sekcje" bare {onclose}>
  <nav class="sections" aria-label="Sekcje">
    {#each SCREENS as screen (screen.id)}
      <a
        href={hashFor(screen.id)}
        aria-current={app.tab === screen.id ? "page" : undefined}
        onclick={onclose}
      >
        <span class="name">{screen.label}</span>
        {#if counts[screen.id]}<span class="count">{counts[screen.id]}</span>{/if}
      </a>
    {/each}
    <button type="button" class="settings" onclick={settings}>Ustawienia</button>
  </nav>
</BottomSheet>

<style>
  .sections {
    display: flex;
    flex-direction: column;
  }

  a {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 7px 0;
    color: var(--ink);
    text-decoration: none;
    font: 600 22px/1.25 var(--title);
    letter-spacing: -0.01em;
  }

  a[aria-current="page"] .name::after {
    content: "";
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-left: 10px;
    border-radius: 50%;
    background: var(--ink);
    vertical-align: middle;
  }

  .count {
    font: 400 14px var(--ui);
    color: var(--ink-3);
  }

  .settings {
    margin-top: 12px;
    padding: 14px 0 7px;
    border: 0;
    border-top: 1px solid var(--line);
    background: transparent;
    color: var(--ink-2);
    font: 400 15px var(--ui);
    letter-spacing: -0.01em;
    text-align: left;
  }
</style>
