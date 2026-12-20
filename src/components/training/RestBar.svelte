<script lang="ts">
  import { TEXTS as t } from "../../lib/training/data/texts.ts";
  import { rest } from "../../lib/training/rest.svelte.ts";
  import { clockText } from "../../lib/training/text.ts";

  const over = $derived(rest.on && rest.left === 0);
  const share = $derived(rest.total ? rest.left / rest.total : 0);
</script>

{#if rest.on}
  <div class="rest" class:over role="region" aria-label={t.timer.label}>
    <div class="line" style:transform="scaleX({share})" aria-hidden="true"></div>
    <p class="text">
      <span>{over ? t.timer.over : t.timer.label}</span>
      <span class="clock" role="timer">{clockText(rest.left)}</span>
    </p>
    {#if !over}
      <button type="button" onclick={() => rest.more(15)}>{t.timer.more}</button>
    {/if}
    <button type="button" onclick={() => rest.stop()}>{over ? t.timer.close : t.timer.skip}</button>
  </div>
{/if}
<p class="sr-only" aria-live="polite">{over ? t.timer.over : ""}</p>

<style>
  .rest {
    position: fixed;
    right: 12px;
    bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 10px);
    left: 12px;
    z-index: 9;
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 456px;
    margin: 0 auto;
    padding: 10px 10px 10px 16px;
    overflow: hidden;
    border-radius: 18px;
    background: var(--accent);
    color: var(--on-accent);
  }

  .rest.over {
    background: var(--mine);
    color: var(--mine-on);
  }

  .line {
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    background: currentColor;
    opacity: 0.55;
    transform-origin: left;
    transition: transform 0.25s linear;
  }

  .text {
    display: flex;
    flex: 1;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
    font-weight: 600;
  }

  .clock {
    font: 650 28px/1 var(--num);
    font-variant-numeric: tabular-nums;
  }

  button {
    flex: none;
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid currentColor;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: 600 14px var(--ui);
  }
</style>
