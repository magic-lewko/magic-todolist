<script lang="ts">
  import { app, type AddType } from "../lib/app.svelte.ts";
  import type { TabId } from "../lib/tabs.ts";

  const DEFAULT_TYPE: Record<TabId, AddType> = {
    dzis: "task",
    zadania: "task",
    zakupy: "shop",
    obowiazki: "chore",
    kalendarz: "event",
    budzet: "expense",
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
  <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
    <path d="M11 4v14M4 11h14" />
  </svg>
</button>

<style>
  .plus {
    display: grid;
    width: 54px;
    height: 54px;
    place-items: center;
    border: 0;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
  }

  svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
