<script lang="ts">
  import { applyUpdate } from "../lib/sw-client.ts";
</script>

<div class="update-bar" role="status">
  <span>Jest nowa wersja aplikacji.</span>
  <button type="button" onclick={applyUpdate}>Odśwież</button>
</div>
