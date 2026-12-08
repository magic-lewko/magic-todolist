<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { hashFor, TABS } from "../lib/tabs.ts";
  import Icon from "./Icon.svelte";
</script>

<nav class="tabbar" aria-label="Sekcje aplikacji">
  {#each TABS as tab (tab.id)}
    <a href={hashFor(tab.id)} aria-current={app.tab === tab.id ? "page" : undefined}>
      <span class="tab-icon"><Icon name={tab.icon} /></span>
      {tab.label}
    </a>
  {/each}
</nav>
