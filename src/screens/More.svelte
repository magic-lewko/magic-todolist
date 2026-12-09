<script lang="ts">
  import Icon from "../components/Icon.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import { app } from "../lib/app.svelte.ts";
  import { leftText, monthOf, monthSummary } from "../lib/budget.ts";
  import { choresSubtitle } from "../lib/chores.ts";
  import { today } from "../lib/dates.ts";
  import { hashFor } from "../lib/tabs.ts";
  import { THEME_CHOICES } from "../lib/theme.ts";
  import { theme } from "../lib/theme.svelte.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const names = $derived(snapshot.household.people.map((person) => person.name).join(" i "));
  const connection = $derived(app.source === "sheet" ? "połączone z arkuszem" : "tryb demo");
  const month = $derived(
    monthSummary(snapshot.expenses, snapshot.household.budget, monthOf(today())),
  );
  const tiles = $derived([
    { tab: "obowiazki", icon: "home", name: "Obowiązki", meta: choresSubtitle(snapshot, today()) },
    { tab: "budzet", icon: "wallet", name: "Budżet", meta: leftText(month.spent, month.limit) },
    { tab: "trening", icon: "dumbbell", name: "Trening", meta: "Dziennik siłowni" },
    { tab: "jedzonko", icon: "bowl", name: "Jedzonko", meta: "Plan posiłków i szejki" },
  ] as const);
</script>

<ScreenHeader sub="" title="Więcej" {snapshot} />
<nav class="tiles" aria-label="Więcej">
  {#each tiles as tile (tile.tab)}
    <a class="tile" href={hashFor(tile.tab)}>
      <span class="tile-icon"><Icon name={tile.icon} /></span>
      <span>
        <span class="tile-name">{tile.name}</span>
        <span class="tile-meta">{tile.meta}</span>
      </span>
    </a>
  {/each}
  <button type="button" class="tile wide" onclick={() => (app.settingsOpen = true)}>
    <span class="tile-icon"><Icon name="gear" /></span>
    <span>
      <span class="tile-name">Ustawienia</span>
      <span class="tile-meta">{names}, {connection}</span>
    </span>
  </button>
</nav>

<section class="look" aria-labelledby="look-title">
  <h2 id="look-title">Wygląd</h2>
  <div class="seg" role="group" aria-labelledby="look-title">
    {#each THEME_CHOICES as option (option.choice)}
      <button
        type="button"
        aria-pressed={theme.choice === option.choice}
        onclick={() => theme.choose(option.choice)}
      >
        {option.label}
      </button>
    {/each}
  </div>
  <p class="look-note">Auto: jak w telefonie. Wybór zostaje na tym telefonie.</p>
</section>

<style>
  .tiles {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .tile {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-height: 128px;
    padding: 14px;
    border: 0;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: var(--shadow);
    color: var(--ink);
    text-align: left;
    text-decoration: none;
  }

  .tile.wide {
    grid-column: span 2;
    flex-direction: row;
    align-items: center;
    gap: 12px;
    min-height: 0;
  }

  .tile-icon {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    margin-bottom: auto;
    border-radius: 12px;
    background: var(--surface-2);
  }

  .tile.wide .tile-icon {
    margin-bottom: 0;
  }

  .tile-name {
    display: block;
    font: 650 16px/1.25 var(--title);
  }

  .tile-meta {
    display: block;
    color: var(--ink-3);
    font-size: 13px;
    line-height: 1.35;
  }

  .look {
    margin-top: 22px;
  }

  .look h2 {
    margin: 0 2px 8px;
    color: var(--ink-2);
    font: 650 14px var(--ui);
  }

  .seg {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 16px;
    background: var(--surface-2);
  }

  .seg button {
    flex: 1;
    padding: 10px 0;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--ink-2);
    font: 600 14px var(--ui);
  }

  .seg button[aria-pressed="true"] {
    background: var(--surface);
    color: var(--ink);
    box-shadow: var(--shadow);
  }

  .look-note {
    margin: 8px 2px 0;
    color: var(--ink-3);
    font-size: 12.5px;
  }
</style>
