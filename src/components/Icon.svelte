<script lang="ts">
  import type { IconName } from "../lib/tabs.ts";

  let { name }: { name: IconName } = $props();
</script>

<svg
  class="icon"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === "today"}
    <circle cx="12" cy="12" r="4" />
    <path
      d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
    />
  {:else if name === "tasks"}
    <path d="M10 6.5h10M10 12h10M10 17.5h10" />
    <path d="M3.5 6.5 5 8l2.5-3M3.5 12 5 13.5l2.5-3M3.5 17.5 5 19l2.5-3" />
  {:else if name === "basket"}
    <path d="M3 9.5h18l-1.6 8.7a2 2 0 0 1-2 1.8H6.6a2 2 0 0 1-2-1.8z" />
    <path d="M8 9.5l3-5.5M16 9.5l-3-5.5M9 13.5v3M12 13.5v3M15 13.5v3" />
  {:else if name === "home"}
    <path d="M3 11 12 4l9 7" />
    <path d="M5.5 9.5V19a1 1 0 0 0 1 1H10v-5.5h4V20h3.5a1 1 0 0 0 1-1V9.5" />
  {:else if name === "more"}
    <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
  {:else if name === "gear"}
    <circle cx="12" cy="12" r="3.2" />
    <path
      d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"
    />
  {:else if name === "wallet"}
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
    <path
      d="M4 7.5V18a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-9.5a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5z"
    />
    <path d="M16 14.2h.01" stroke-width="2.6" />
  {:else if name === "dumbbell"}
    <path d="M8.5 12h7" />
    <rect x="4.5" y="7" width="4" height="10" rx="1.4" />
    <rect x="15.5" y="7" width="4" height="10" rx="1.4" />
    <path d="M2.5 10v4M21.5 10v4" />
  {:else if name === "bowl"}
    <path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z" />
    <path d="M9 20h6M10 8.5c0-1.5 1.5-1.5 1.5-3M14 8.5c0-1.5 1.5-1.5 1.5-3" />
  {:else}
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8.5 3v4M15.5 3v4" />
  {/if}
</svg>
