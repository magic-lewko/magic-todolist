<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    title,
    status,
    open = $bindable(false),
    children,
  }: { title: string; status: string; open?: boolean; children: Snippet } = $props();
</script>

<details class="fcard" bind:open>
  <summary>
    <h2>{title}</h2>
    <span class="status folds">{status}</span>
  </summary>
  <div class="inner">
    {@render children()}
  </div>
</details>
