<script lang="ts">
  import "../components/training/training.css";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import Backup from "../components/training/Backup.svelte";
  import History from "../components/training/History.svelte";
  import LogPanel from "../components/training/LogPanel.svelte";
  import People from "../components/training/People.svelte";
  import Plans from "../components/training/Plans.svelte";
  import Programs from "../components/training/Programs.svelte";
  import Progress from "../components/training/Progress.svelte";
  import RestBar from "../components/training/RestBar.svelte";
  import SendPlans from "../components/training/SendPlans.svelte";
  import { readLink } from "../components/training/plans-link.ts";
  import { keepScreenOn } from "../components/training/wake-lock.ts";
  import { TEXTS as t } from "../lib/training/data/texts.ts";
  import { fill } from "../lib/training/format.ts";
  import { SUB_TABS, training } from "../lib/training/store.svelte.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const me = $derived(snapshot.household.people.find((person) => person.id === snapshot.me));
  const sub = $derived(
    training.active ? fill(t.log.runningSub, { name: training.active.name }) : "",
  );

  $effect(() => {
    if (me) training.adopt({ id: me.id, name: me.name });
  });

  $effect(() => (training.running ? keepScreenOn() : undefined));

  $effect(() => {
    void readLink();
    const onHash = () => void readLink();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  });
</script>

<ScreenHeader {sub} title="Trening" {snapshot} />
<div class="training">
  <div class="seg" role="group" aria-label={t.tabs.label}>
    {#each SUB_TABS as tab (tab)}
      <button
        type="button"
        aria-pressed={training.tab === tab}
        onclick={() => training.setTab(tab)}
      >
        {t.tabs[tab]}
      </button>
    {/each}
  </div>
  {#if training.s.people.length > 1}
    <People />
  {/if}

  {#if training.tab === "log"}
    <LogPanel />
  {:else if training.tab === "progress"}
    <Progress />
    <History />
  {:else}
    {#if training.linkMessage}
      <p class="plan-note" role="status">{training.linkMessage}</p>
    {/if}
    <Plans />
    <Programs />
    <SendPlans />
    <Backup />
  {/if}
  <RestBar />
</div>
