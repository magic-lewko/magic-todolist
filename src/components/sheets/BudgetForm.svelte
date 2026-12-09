<script lang="ts">
  import { untrack } from "svelte";
  import { setBudget } from "../../lib/actions.ts";
  import { perform, stamp } from "../../lib/session.ts";
  import { capitalise } from "../../lib/shop.ts";
  import type { BudgetLimit, Snapshot } from "../../lib/types.ts";

  let { snapshot, onDone }: { snapshot: Snapshot; onDone: () => void } = $props();

  interface Line {
    key: number;
    category: string;
    limit: string;
  }

  let next = 0;
  const line = (category: string, limit: string): Line => ({ key: next++, category, limit });

  let lines = $state<Line[]>(
    untrack(() =>
      snapshot.household.budget.map((item) =>
        line(item.category, item.limit > 0 ? String(item.limit / 100) : ""),
      ),
    ),
  );
  let fresh = $state("");

  const clean = (name: string) => capitalise(name.replace(/[,;\n]/g, " ").replace(/\s+/g, " "));
  const taken = (name: string) =>
    lines.some((item) => item.category.trim().toLowerCase() === name.toLowerCase());

  function addLine(): void {
    const name = clean(fresh);
    if (name === "" || taken(name)) return;
    lines.push(line(name, ""));
    fresh = "";
  }

  function limits(): BudgetLimit[] {
    return lines
      .map((item) => ({
        category: clean(item.category),
        limit: (Number.parseInt(item.limit.replace(/\D/g, ""), 10) || 0) * 100,
      }))
      .filter((item) => item.category !== "");
  }

  async function save(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    await perform(setBudget(limits(), stamp()));
    onDone();
  }
</script>

<form onsubmit={save}>
  <p class="lead">Limit na miesiąc w złotych. Puste pole: bez limitu.</p>
  <ul class="lines">
    {#each lines as item, index (item.key)}
      <li>
        <input class="name" bind:value={item.category} aria-label="Kategoria" autocomplete="off" />
        <span class="money">
          <input
            bind:value={item.limit}
            inputmode="numeric"
            placeholder="-"
            aria-label="Limit: {item.category}"
            autocomplete="off"
          />
          <span aria-hidden="true">zł</span>
        </span>
        <button
          type="button"
          class="drop"
          aria-label="Usuń kategorię {item.category}"
          onclick={() => lines.splice(index, 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
        </button>
      </li>
    {/each}
  </ul>
  <div class="add">
    <input
      bind:value={fresh}
      placeholder="Nowa kategoria"
      aria-label="Nowa kategoria"
      autocomplete="off"
      onkeydown={(event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        addLine();
      }}
    />
    <button type="button" class="btn-quiet" disabled={clean(fresh) === ""} onclick={addLine}>
      Dodaj
    </button>
  </div>
  <button class="btn" type="submit">Zapisz limity</button>
  <button class="btn-quiet" type="button" onclick={onDone}>Zamknij</button>
</form>

<style>
  .lines {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .name {
    flex: 1;
    min-width: 0;
  }

  .money {
    position: relative;
    flex: none;
    width: 108px;
  }

  .money input {
    width: 100%;
    padding-right: 34px;
    font-family: var(--num);
    text-align: right;
  }

  .money span {
    position: absolute;
    top: 50%;
    right: 12px;
    color: var(--ink-3);
    font-size: 14px;
    transform: translateY(-50%);
  }

  .drop {
    display: grid;
    flex: none;
    width: 40px;
    height: 40px;
    place-items: center;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: var(--ink-3);
  }

  .drop svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
  }

  .add {
    display: flex;
    gap: 8px;
    margin: 12px 0 4px;
  }

  .add input {
    flex: 1;
    min-width: 0;
  }

  .add .btn-quiet {
    flex: none;
    width: auto;
    margin: 0;
    padding: 0 16px;
  }
</style>
