<script lang="ts">
  import { texts } from "../../lib/food/data/texts.ts";
  import { packText, planLink } from "../../lib/food/link.ts";
  import { backupText } from "../../lib/food/saved.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";

  let { store }: { store: FoodStore } = $props();

  let link = $state("");
  let message = $state("");
  const canShare = typeof navigator.share === "function";

  $effect(() => {
    const text = backupText(store.s);
    let stale = false;
    void packText(text).then((code) => {
      if (!stale) link = planLink(`${location.origin}${location.pathname}`, code);
    });
    return () => {
      stale = true;
    };
  });

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(link);
      message = texts.send.copied;
    } catch {
      message = texts.send.copyBad;
    }
  }

  async function share(): Promise<void> {
    try {
      await navigator.share({ title: texts.send.title, url: link });
    } catch {
      message = "";
    }
  }
</script>

<p class="note">{texts.send.hint}</p>
<div class="row-tools">
  <button type="button" class="pill" disabled={!link} onclick={copy}>{texts.send.copy}</button>
  {#if canShare}
    <button type="button" class="pill" disabled={!link} onclick={share}>{texts.send.share}</button>
  {/if}
</div>
{#if message}<p class="note" role="status">{message}</p>{/if}
