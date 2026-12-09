<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { rest } from "../../lib/training/rest.svelte.ts";
  import { backupName, backupText, restore } from "../../lib/training/saved.ts";
  import { training } from "../../lib/training/store.svelte.ts";

  let input: HTMLInputElement;
  let message = $state("");

  function download(): void {
    const now = new Date();
    const blob = new Blob([backupText(training.s, now)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = backupName(now);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** A backup of this app or of the portfolio Trening replaces everything, after a yes. */
  async function upload(field: HTMLInputElement): Promise<void> {
    const file = field.files?.[0];
    field.value = "";
    if (!file) return;
    const saved = restore(await file.text());
    if (!saved) {
      message = t.data.importBad;
      return;
    }
    if (!window.confirm(t.data.importAsk)) return;
    rest.stop();
    training.replace(saved);
    message = t.data.imported;
  }
</script>

<h2 class="sub-h">{t.data.title}</h2>
<div class="card backup">
  <p class="note">{t.data.saved}</p>
  <div class="row-actions">
    <button type="button" class="quiet" onclick={download}>{t.data.export}</button>
    <button type="button" class="quiet" onclick={() => input.click()}>{t.data.import}</button>
  </div>
  <input
    bind:this={input}
    class="sr-only"
    type="file"
    accept="application/json,.json"
    tabindex="-1"
    aria-hidden="true"
    onchange={(e) => upload(e.currentTarget)}
  />
  {#if message}<p class="note" role="status">{message}</p>{/if}
</div>
