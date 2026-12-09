<script lang="ts">
  import { texts } from "../../lib/food/data/texts.ts";
  import { addMember, removeMember, setKcal } from "../../lib/food/edit.ts";
  import { fill } from "../../lib/food/format.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import { memberName } from "../../lib/food/view.ts";
  import KcalStepper from "./KcalStepper.svelte";

  let { store }: { store: FoodStore } = $props();
</script>

<ul class="rows members">
  {#each store.s.members as member, i (member.id)}
    <li class="member">
      <label class="field">
        <span class="lbl">{texts.who.name}</span>
        <input
          type="text"
          autocomplete="off"
          placeholder={fill(texts.who.namePlaceholder, { n: i + 1 })}
          bind:value={member.name}
        />
      </label>
      <KcalStepper {member} onset={(kcal) => setKcal(store.s, member.id, kcal)} />
      {#if store.s.members.length > 1}
        <button
          type="button"
          class="remove"
          aria-label={fill(texts.who.remove, { name: memberName(member.name, i) })}
          onclick={() => removeMember(store.s, member.id)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      {/if}
    </li>
  {/each}
</ul>
<div class="row-tools">
  <button type="button" class="pill" onclick={() => addMember(store.s)}>{texts.who.add}</button>
</div>

<style>
  .member {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 40px;
    align-items: end;
    gap: 10px;
    padding: 12px 0;
  }

  .member > :global(*:not(.remove)) {
    grid-column: 1;
  }

  .member .remove {
    grid-column: 2;
    grid-row: 1;
  }

  .members > .member:first-child {
    padding-top: 0;
  }
</style>
