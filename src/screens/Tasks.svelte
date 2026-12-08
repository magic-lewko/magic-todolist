<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import WorkInProgress from "../components/WorkInProgress.svelte";
  import { openTasks } from "../lib/summary.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();
</script>

<ScreenHeader sub={`${openTasks(snapshot)} do zrobienia`} title="Zadania" {snapshot} />
<WorkInProgress />
