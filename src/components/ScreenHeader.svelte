<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { sub, title, snapshot }: { sub: string; title: string; snapshot: Snapshot } = $props();

  const me = $derived(snapshot.household.people.find((person) => person.id === snapshot.me));
</script>

<header class="screen-header">
  <div>
    {#if sub}<p class="screen-sub">{sub}</p>{/if}
    <h1>{title}</h1>
  </div>
  <button
    type="button"
    class="avatar"
    aria-label="Ustawienia"
    title="Ustawienia"
    onclick={() => (app.settingsOpen = true)}
  >
    {me ? me.name.charAt(0) : "?"}
  </button>
</header>
