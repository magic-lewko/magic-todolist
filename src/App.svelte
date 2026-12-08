<script lang="ts">
  import Settings from "./components/Settings.svelte";
  import SyncBar from "./components/SyncBar.svelte";
  import TabBar from "./components/TabBar.svelte";
  import UpdateBar from "./components/UpdateBar.svelte";
  import { app } from "./lib/app.svelte.ts";
  import Calendar from "./screens/Calendar.svelte";
  import Chores from "./screens/Chores.svelte";
  import Shopping from "./screens/Shopping.svelte";
  import Tasks from "./screens/Tasks.svelte";
  import Today from "./screens/Today.svelte";

  const screens = {
    dzis: Today,
    zadania: Tasks,
    zakupy: Shopping,
    obowiazki: Chores,
    kalendarz: Calendar,
  };

  const Screen = $derived(screens[app.tab]);
</script>

<div class="shell">
  {#if app.updateReady}
    <UpdateBar />
  {/if}
  {#if app.source === "demo"}
    <p class="demo-note">Tryb demo: przykładowe dane, nic nie trafia do Google.</p>
  {/if}
  <SyncBar />
  <main class="content">
    {#if app.snapshot}
      <Screen snapshot={app.snapshot} />
    {:else if app.loadError}
      <p class="wip">{app.loadError}</p>
    {:else if app.source === "sheet"}
      <p class="wip">Wczytuję dane z arkusza…</p>
    {/if}
  </main>
  <TabBar />
  <Settings />
</div>
