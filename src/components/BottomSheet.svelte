<script lang="ts">
  import type { Snippet } from "svelte";
  import { sheetDrag } from "./sheet-drag.ts";

  let {
    open,
    title,
    bare = false,
    onclose,
    children,
  }: {
    open: boolean;
    title: string;
    bare?: boolean;
    onclose: () => void;
    children: Snippet;
  } = $props();

  const titleId = $props.id();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} class="sheet" aria-labelledby={titleId} {onclose}>
  <div class="sheet-top" {@attach sheetDrag}>
    <div class="grab" aria-hidden="true"></div>
    <h2 id={titleId} class:visually-hidden={bare}>{title}</h2>
  </div>
  {@render children()}
</dialog>
