<script lang="ts">
  import { training } from "../../lib/training/store.svelte.ts";
  import StartList from "./StartList.svelte";
  import Summary from "./Summary.svelte";
  import Workout from "./Workout.svelte";

  const summary = $derived(
    training.s.sessions.find((s) => s.id === training.summaryId && s.person === training.s.person),
  );
</script>

{#if summary}
  <Summary session={summary} />
{/if}
{#if training.active}
  <Workout active={training.active} />
{:else}
  <StartList />
{/if}
