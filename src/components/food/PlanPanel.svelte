<script lang="ts">
  import type { BookDishes } from "../../lib/food/book.ts";
  import type { Cooking } from "../../lib/food/cooking.ts";
  import { texts } from "../../lib/food/data/texts.ts";
  import { fold } from "../../lib/food/edit.ts";
  import { gaps } from "../../lib/food/menu.ts";
  import { dishesStatus, eatsStatus, whenStatus, whoStatus } from "../../lib/food/plan-status.ts";
  import type { Planned } from "../../lib/food/setup.ts";
  import type { FoodStore } from "../../lib/food/store.svelte.ts";
  import BackupSection from "./BackupSection.svelte";
  import DishesSection from "./DishesSection.svelte";
  import EatsSection from "./EatsSection.svelte";
  import Fold from "./Fold.svelte";
  import SendSection from "./SendSection.svelte";
  import WhenSection from "./WhenSection.svelte";
  import WhoSection from "./WhoSection.svelte";

  let {
    store,
    planned,
    book,
    cookings,
    today,
    message,
    onnext,
  }: {
    store: FoodStore;
    planned: Planned;
    book: BookDishes;
    cookings: Cooking[];
    today: string;
    message: string;
    onnext: () => void;
  } = $props();

  const s = $derived(store.s);
  const missing = $derived(gaps(planned.menu).filter((gap) => gap.level === "none"));
  const eatDays = $derived(cookings.reduce((sum, cooking) => sum + cooking.days, 0));

  function opened(section: string) {
    return {
      get: () => !s.folded.includes(section),
      set: (open: boolean) => fold(s, section, !open),
    };
  }

  const who = opened("who");
  const eats = opened("eats");
  const dishes = opened("dishes");
  const when = opened("when");
</script>

{#if message}<p class="warn" role="status">{message}</p>{/if}
<Fold title={texts.who.title} status={whoStatus(s.members)} bind:open={who.get, who.set}>
  <WhoSection {store} />
</Fold>
<Fold
  title={texts.foods.title}
  status={eatsStatus(s.members, planned.skip.size, missing)}
  bind:open={eats.get, eats.set}
>
  <EatsSection {store} {planned} />
</Fold>
<Fold
  title={texts.dishes.title}
  status={dishesStatus(planned.menu, planned.own)}
  bind:open={dishes.get, dishes.set}
>
  <DishesSection {store} {planned} {book} />
</Fold>
<Fold
  title={texts.when.title}
  status={whenStatus(s.start, s.length, eatDays)}
  bind:open={when.get, when.set}
>
  <WhenSection {store} {cookings} {today} />
</Fold>
<Fold title={texts.send.title} status={texts.send.status}>
  <SendSection {store} />
</Fold>
<Fold title={texts.data.title} status={texts.data.status}>
  <BackupSection {store} />
</Fold>
<p class="note">{texts.saved}</p>
<button type="button" class="btn" onclick={onnext}>{texts.next}</button>
