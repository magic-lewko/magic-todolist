<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { plansLink } from "./plans-link.ts";

  let link = $state("");
  let message = $state("");
  const canShare = typeof navigator.share === "function";

  $effect(() => {
    let stale = false;
    void plansLink().then((made) => {
      if (!stale) link = made;
    });
    return () => {
      stale = true;
    };
  });

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(link);
      message = t.send.copied;
    } catch {
      message = t.send.copyBad;
    }
  }

  async function share(): Promise<void> {
    try {
      await navigator.share({ title: t.send.shareTitle, url: link });
    } catch {
      return;
    }
  }
</script>

<h2 class="sub-h">{t.send.title}</h2>
<div class="card send">
  <p class="note">{t.send.hint}</p>
  <div class="row-actions">
    <button type="button" class="quiet" disabled={!link} onclick={copy}>{t.send.copy}</button>
    {#if canShare}
      <button type="button" class="quiet" disabled={!link} onclick={share}>{t.send.share}</button>
    {/if}
  </div>
  {#if message}<p class="note" role="status">{message}</p>{/if}
</div>
