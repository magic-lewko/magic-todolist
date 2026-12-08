<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import WorkInProgress from "../components/WorkInProgress.svelte";
  import { longDate, today } from "../lib/dates.ts";
  import { tasksDueBy } from "../lib/summary.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const day = today();
  const due = $derived(tasksDueBy(snapshot, day));
</script>

<ScreenHeader sub={`${due} do zrobienia na dziś`} title={longDate(day)} {snapshot} />
<WorkInProgress />
