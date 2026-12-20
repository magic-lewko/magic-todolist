<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    sub,
    title,
    hidden = false,
    children,
  }: { sub: string; title: string; hidden?: boolean; children?: Snippet } = $props();
</script>

{#if hidden}
  <h1 class="visually-hidden">{title}</h1>
{:else}
  <header class="screen-header">
    {#if sub}<p class="kicker">{sub}</p>{/if}
    <div class="title-row">
      <h1>{title}</h1>
      {@render children?.()}
    </div>
  </header>
{/if}

<style>
  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
</style>
