<script lang="ts">
  import { app, type AddType } from "../lib/app.svelte.ts";
  import type { TabId } from "../lib/tabs.ts";

  const DEFAULT_TYPE: Record<TabId, AddType> = {
    dzis: "task",
    zadania: "task",
    zakupy: "shop",
    obowiazki: "chore",
    kalendarz: "event",
    wiecej: "task",
    budzet: "expense",
    trening: "task",
    jedzonko: "task",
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
    border-radius: 19px;
    background: var(--accent);
    color: var(--on-accent);
    box-shadow: 0 8px 22px rgb(0 0 0 / 0.22);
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
