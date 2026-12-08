<script lang="ts">
  import type { Snapshot } from "../lib/types.ts";

  let { sub, title, snapshot }: { sub: string; title: string; snapshot: Snapshot } = $props();

  const me = $derived(snapshot.household.people.find((person) => person.id === snapshot.me));
</script>

<header class="screen-header">
  <div>
    <p class="screen-sub">{sub}</p>
    <h1>{title}</h1>
  </div>
  {#if me}
    <span class="avatar" role="img" aria-label={me.name} title={me.name}>{me.name.charAt(0)}</span>
  {/if}
</header>
