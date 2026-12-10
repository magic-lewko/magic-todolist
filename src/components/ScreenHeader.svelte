<script lang="ts">
  import type { Snapshot } from "../lib/types.ts";

  let {
    sub,
    title,
    hidden = false,
  }: { sub: string; title: string; hidden?: boolean; snapshot: Snapshot } = $props();
</script>

{#if hidden}
  <h1 class="visually-hidden">{title}</h1>
{:else}
  <header class="screen-header">
    <h1>{title}</h1>
    {#if sub}<p class="screen-sub">{sub}</p>{/if}
  </header>
{/if}
