<script lang="ts">
  import AddButton from "./components/AddButton.svelte";
  import Settings from "./components/Settings.svelte";
  import Sheets from "./components/Sheets.svelte";
  import SyncBar from "./components/SyncBar.svelte";
  import TabBar from "./components/TabBar.svelte";
  import UpdateBar from "./components/UpdateBar.svelte";
  import { app } from "./lib/app.svelte.ts";
  import Calendar from "./screens/Calendar.svelte";
  import Chores from "./screens/Chores.svelte";
  import More from "./screens/More.svelte";
  import Shopping from "./screens/Shopping.svelte";
  import Tasks from "./screens/Tasks.svelte";
  import Today from "./screens/Today.svelte";

  const screens = {
    dzis: Today,
    zadania: Tasks,
    zakupy: Shopping,
    obowiazki: Chores,
    kalendarz: Calendar,
    wiecej: More,
  };

  const Screen = $derived(screens[app.tab]);
  const seenBySecond = $derived(app.snapshot?.me === "p2");
</script>

<div
  class="shell"
  style:--mine={seenBySecond ? "var(--p2)" : null}
  style:--mine-on={seenBySecond ? "var(--p2-on)" : null}
  style:--other={seenBySecond ? "var(--p1)" : null}
  style:--other-on={seenBySecond ? "var(--p1-on)" : null}
>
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
  {#if app.snapshot}
    <AddButton />
  {/if}
  <TabBar />
  <Settings />
  <Sheets />
</div>
