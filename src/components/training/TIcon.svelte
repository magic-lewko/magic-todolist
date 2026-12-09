<script lang="ts">
  let { name }: { name: "minus" | "plus" | "close" | "check" } = $props();
</script>

<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
  {#if name === "minus"}
    <path d="M5 12h14" />
  {:else if name === "plus"}
    <path d="M12 5v14M5 12h14" />
  {:else if name === "close"}
    <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
  {:else}
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  {/if}
</svg>

<style>
  .ico {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
