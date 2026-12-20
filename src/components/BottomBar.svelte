<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { BAR_SCREENS, hasAddButton, hashFor, isMoreScreen } from "../lib/tabs.ts";
  import AddButton from "./AddButton.svelte";
  import Icon from "./Icon.svelte";
  import SectionsSheet from "./SectionsSheet.svelte";
  import UndoBar from "./UndoBar.svelte";

  let open = $state(false);
</script>

<nav class="tabbar" aria-label="Sekcje aplikacji">
  {#each BAR_SCREENS as screen (screen.id)}
    <a href={hashFor(screen.id)} aria-current={app.tab === screen.id ? "page" : undefined}>
      <Icon name={screen.icon} />
      <span>{screen.label}</span>
    </a>
  {/each}
  <button
    type="button"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-current={isMoreScreen(app.tab) ? "page" : undefined}
    onclick={() => (open = true)}
  >
    <Icon name="more" />
    <span>Więcej</span>
  </button>
</nav>
{#if hasAddButton(app.tab)}<AddButton />{/if}
<UndoBar />
<SectionsSheet {open} onclose={() => (open = false)} />

<style>
  .tabbar {
    position: fixed;
    left: 50%;
    bottom: 0;
    z-index: 10;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    width: 100%;
    max-width: 480px;
    height: calc(var(--tabbar-height) + env(safe-area-inset-bottom));
    padding: 6px 4px env(safe-area-inset-bottom);
    border-top: 1px solid var(--line);
    background: var(--bar);
    transform: translateX(-50%);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }

  a,
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 2px;
    padding: 2px 0 0;
    border: 0;
    background: none;
    color: var(--ink-3);
    font: 600 11px/1.2 var(--ui);
    text-decoration: none;
    letter-spacing: 0.01em;
  }

  [aria-current="page"] {
    color: var(--ink);
  }

  .tabbar :global(.icon) {
    width: 24px;
    height: 24px;
  }
</style>
