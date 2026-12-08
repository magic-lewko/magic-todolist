<script lang="ts">
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import WorkInProgress from "../components/WorkInProgress.svelte";
  import { itemsToBuy } from "../lib/summary.ts";
  import { plural } from "../lib/text.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const sub = $derived(`${plural(itemsToBuy(snapshot), "rzecz", "rzeczy", "rzeczy")} do kupienia`);
</script>

<ScreenHeader {sub} title="Zakupy" {snapshot} />
<WorkInProgress />
