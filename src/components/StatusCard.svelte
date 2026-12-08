<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { initial } from "../lib/people.ts";
  import { personNow, statusCardText } from "../lib/status.ts";
  import type { Person, Snapshot } from "../lib/types.ts";

  let { snapshot, person, now }: { snapshot: Snapshot; person: Person; now: Date } = $props();

  const mine = $derived(person.id === snapshot.me);
  const card = $derived(statusCardText(personNow(snapshot, person.id, now)));
</script>

{#snippet lines()}
  <span class="who"><span class="av">{initial(person.name)}</span>{mine ? "Ty" : person.name}</span>
  {#if mine}<span class="edit">Zmień</span>{/if}
  <span class="what">{card.title}</span>
  {#if card.place}<span class="where">{card.place}</span>{/if}
  <span class="until">{card.until}</span>
  <span class="src">{card.source}</span>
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
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    min-width: 0;
    min-height: 164px;
    padding: 13px 14px 12px;
    border: 0;
    border-radius: 20px;
    background: var(--home);
    color: #fff;
    text-align: left;
  }

  .st.p1 {
    background: var(--pine);
  }

  .st.p2 {
    background: var(--plum);
  }

  .st.idle {
    background: var(--porcelain);
    color: var(--ink);
  }

  .st.idle.p1 {
    background: var(--pine-soft);
  }

  .st.idle.p2 {
    background: var(--plum-soft);
  }

  .who {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }

  .av {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.22);
    color: #fff;
    font: 600 11.5px/1 var(--num);
  }

  .idle .av {
    background: var(--home);
  }

  .idle.p1 .av {
    background: var(--pine);
  }

  .idle.p2 .av {
    background: var(--plum);
  }

  .edit {
    position: absolute;
    top: 12px;
    right: 12px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.2);
    font-size: 11.5px;
  }

  .idle .edit {
    background: #fff;
  }

  .what {
    margin-top: 14px;
    font: 600 20px/1.15 var(--num);
    overflow-wrap: anywhere;
  }

  .where {
    margin-top: 3px;
    font-size: 13.5px;
    opacity: 0.9;
  }

  .until {
    margin-top: auto;
    padding-top: 12px;
    font: 500 30px/1 var(--num);
    letter-spacing: -0.01em;
  }

  .src {
    margin-top: 6px;
    font-size: 11.5px;
    opacity: 0.88;
  }
</style>
