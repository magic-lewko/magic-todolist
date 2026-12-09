<script lang="ts">
  import type { Member } from "../../lib/food/model.ts";
  import { memberName } from "../../lib/food/view.ts";

  let {
    members,
    current,
    label,
    onpick,
  }: { members: Member[]; current: string; label: string; onpick: (id: string) => void } = $props();
</script>

<div class="seg" role="group" aria-label={label}>
  {#each members as member, i (member.id)}
    <button type="button" aria-pressed={member.id === current} onclick={() => onpick(member.id)}>
      {memberName(member.name, i)}
    </button>
  {/each}
</div>
