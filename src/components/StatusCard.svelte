<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { personNow, statusCardText } from "../lib/status.ts";
  import type { Person, Snapshot } from "../lib/types.ts";

  let { snapshot, person, now }: { snapshot: Snapshot; person: Person; now: Date } = $props();

  const mine = $derived(person.id === snapshot.me);
  const card = $derived(statusCardText(personNow(snapshot, person.id, now)));
</script>

{#snippet lines()}
  <span class="who"><span class="dot"></span>{mine ? "Ty" : person.name}</span>
  {#if mine}<span class="edit">Zmień</span>{/if}
  <span class="what">{card.title}</span>
  <span class="sub">
    {#if card.place}<span class="where">{card.place}</span>{/if}
    <span class="src">{card.source}</span>
  </span>
  <span class="until">{card.until}</span>
{/snippet}

{#if mine}
  <button
    type="button"
    class="st {person.id}"
    class:idle={card.idle}
    aria-label="Twój status: {card.title}. Zmień"
    onclick={() => (app.sheet = { kind: "status" })}
  >
    {@render lines()}
  </button>
{:else}
  <div
    class="st {person.id}"
    class:idle={card.idle}
    role="group"
    aria-label="Status: {person.name}"
  >
    {@render lines()}
  </div>
{/if}

<style>
  .st {
    --pc: var(--both);
    --pc-soft: var(--both-soft);
    --pc-ink: var(--both-ink);
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    min-width: 0;
    padding: 12px 14px;
    border: 0;
    border-radius: var(--radius);
    background: var(--pc-soft);
    color: var(--ink);
    text-align: left;
  }

  .st.p1 {
    --pc: var(--p1);
    --pc-soft: var(--p1-soft);
    --pc-ink: var(--p1-ink);
  }

  .st.p2 {
    --pc: var(--p2);
    --pc-soft: var(--p2-soft);
    --pc-ink: var(--p2-ink);
  }

  .who {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 22px;
    color: var(--pc-ink);
    font: 650 13px/1.2 var(--ui);
  }

  .dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--pc);
  }

  .edit {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 4px 9px;
    border-radius: 99px;
    background: var(--surface);
    color: var(--pc-ink);
    font: 600 12px/1.2 var(--ui);
  }

  .what {
    margin-top: 6px;
    font: 650 18px/1.2 var(--title);
    overflow-wrap: anywhere;
  }

  .idle .what {
    color: var(--ink-2);
  }

  .sub {
    color: var(--ink-2);
    font-size: 12px;
    line-height: 1.35;
  }

  .where::after {
    content: " · ";
  }

  .until {
    margin-top: auto;
    padding-top: 6px;
    color: var(--pc-ink);
    font: 600 23px/1 var(--num);
  }
</style>
