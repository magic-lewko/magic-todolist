<script lang="ts">
  import { today } from "../../lib/dates.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { backupText, restore } from "../../lib/food/saved.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";

  let { store }: { store: FoodStore } = $props();

  let fileInput: HTMLInputElement;
  let message = $state("");

  function download(): void {
    const file = new Blob([backupText(store.s, new Date().toISOString())], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${texts.data.file}-${today()}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const saved = restore(await file.text(), today());
    if (!saved) {
      message = texts.data.importBad;
      return;
    }
    if (!window.confirm(texts.data.importAsk)) return;
    store.replace(saved);
    message = texts.data.imported;
  }
</script>

<p class="note">{texts.data.hint}</p>
<div class="row-tools">
  <button type="button" class="pill" onclick={download}>{texts.data.export}</button>
  <button type="button" class="pill" onclick={() => fileInput.click()}>{texts.data.import}</button>
  <input
    bind:this={fileInput}
    class="sr-only"
    type="file"
    accept="application/json,.json"
    tabindex="-1"
    aria-hidden="true"
    onchange={(event) => void upload(event.currentTarget)}
  />
</div>
{#if message}<p class="note" role="status">{message}</p>{/if}
