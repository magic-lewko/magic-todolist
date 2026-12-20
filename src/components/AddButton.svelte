<script lang="ts">
  import { app, type AddType } from "../lib/app.svelte.ts";
  import type { TabId } from "../lib/tabs.ts";

  const DEFAULT_TYPE: Record<TabId, AddType> = {
    dzis: "task",
    zadania: "task",
    zakupy: "shop",
    kalendarz: "event",
    trening: "task",
    jedzonko: "task",
  };
</script>

<button
  type="button"
  class="plus"
  aria-label="Dodaj"
  onclick={() => (app.sheet = { kind: "add", type: DEFAULT_TYPE[app.tab] })}
>
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
</button>

<style>
  .plus {
    position: fixed;
    right: max(18px, calc(50% - 240px + 18px));
    bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 16px);
    z-index: 10;
    display: grid;
    width: 54px;
    height: 54px;
    place-items: center;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: var(--lift);
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
</style>
