<script lang="ts">
  import { app, type AddType } from "../lib/app.svelte.ts";
  import type { TabId } from "../lib/tabs.ts";

  const DEFAULT_TYPE: Record<TabId, AddType> = {
    dzis: "task",
    zadania: "task",
    zakupy: "shop",
    obowiazki: "chore",
    kalendarz: "event",
  };
</script>

<button
  type="button"
  class="fab"
  aria-label="Dodaj"
  onclick={() => (app.sheet = { kind: "add", type: DEFAULT_TYPE[app.tab] })}
>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
</button>

<style>
  .fab {
    position: fixed;
    right: max(18px, calc(50% - 240px + 18px));
    bottom: calc(var(--tabbar-height) + 16px + env(safe-area-inset-bottom));
    z-index: 5;
    display: grid;
    width: 56px;
    height: 56px;
    place-items: center;
    border: 0;
    border-radius: 18px;
    background: var(--ink);
    color: #fff;
    box-shadow: 0 6px 18px rgb(23 40 42 / 0.25);
  }

  svg {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
</style>
