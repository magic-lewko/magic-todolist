<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import WorkInProgress from "../components/WorkInProgress.svelte";
  import { today } from "../lib/dates.ts";
  import { eventsOn } from "../lib/summary.ts";
  import { plural } from "../lib/text.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const count = $derived(eventsOn(snapshot, today()));
  const sub = $derived(`${plural(count, "wydarzenie", "wydarzenia", "wydarzeń")} dziś`);
</script>

<ScreenHeader {sub} title="Kalendarz" {snapshot} />
<WorkInProgress />
