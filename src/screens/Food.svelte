<script lang="ts">
  import "../components/food/food.css";
  import CookPanel from "../components/food/CookPanel.svelte";
  import FoodTabs from "../components/food/FoodTabs.svelte";
  import PlanPanel from "../components/food/PlanPanel.svelte";
  import ShakesPanel from "../components/food/ShakesPanel.svelte";
  import ShopPanel from "../components/food/ShopPanel.svelte";
  import ScreenHeader from "../components/ScreenHeader.svelte";
  import { today } from "../lib/dates.ts";
  import { bookDishes } from "../lib/food/book.ts";
  import { texts } from "../lib/food/data/texts.ts";
  import { fold } from "../lib/food/edit.ts";
  import { fill } from "../lib/food/format.ts";
  import { unpackText } from "../lib/food/link.ts";
  import { bookList, whenStatus } from "../lib/food/plan-status.ts";
  import { restore } from "../lib/food/saved.ts";
  import { planCookings, planFor } from "../lib/food/setup.ts";
  import { foodStore } from "../lib/food/store.svelte.ts";
  import { defaultMembers } from "../lib/food/view.ts";
  import { hashFor, hashQuery } from "../lib/tabs.ts";
  import type { Snapshot } from "../lib/types.ts";

  let { snapshot }: { snapshot: Snapshot } = $props();

  const store = foodStore();
  store.ensureMembers(() => defaultMembers(snapshot.household, snapshot.me));

  const day = today();
  let message = $state("");

  const book = $derived(bookDishes(store.recipes));
  const planned = $derived(planFor(store.s, book));
  const cookings = $derived(planCookings(store.s, planned.choices));
  const ahead = $derived(cookings.filter((cooking) => cooking.iso >= day));
  const eatDays = $derived(cookings.reduce((sum, cooking) => sum + cooking.days, 0));

  async function takePlan(code: string): Promise<string> {
    const saved = restore((await unpackText(code)) ?? "", today());
    if (!saved) return texts.send.bad;
    if (store.hasSaved() && !window.confirm(texts.send.ask)) return "";
    store.replace(saved);
    return texts.send.taken;
  }

  async function takeBook(key: string): Promise<string> {
    const opened = await store.openBookWith(key);
    fold(store.s, "dishes", false);
    return opened ? fill(texts.book.loaded, { list: bookList(book) }) : texts.book.wrong;
  }

  /** A plan or the book's key comes in the address; it leaves the address at once. */
  async function takeFromAddress(): Promise<void> {
    const query = hashQuery(location.hash);
    const plan = query.get("plan");
    const key = query.get("book");
    if (plan === null && key === null) return;
    history.replaceState(null, "", `${location.pathname}${location.search}${hashFor("jedzonko")}`);
    store.setTab("plan");
    if (plan !== null) message = await takePlan(plan);
    if (key !== null) message = await takeBook(key);
  }

  $effect(() => {
    void takeFromAddress().then(() => store.openKeptBook());
    const onHash = () => void takeFromAddress();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  });
</script>

<ScreenHeader
  sub={whenStatus(store.s.start, store.s.length, eatDays)}
  title="Jedzonko"
  {snapshot}
/>
<FoodTabs current={store.tab} onselect={(tab) => store.setTab(tab)} />
<div class="food">
  {#if store.tab === "plan"}
    <PlanPanel
      {store}
      {planned}
      {book}
      {cookings}
      today={day}
      {message}
      onnext={() => store.setTab("cook")}
    />
  {:else if store.tab === "cook"}
    <CookPanel {store} {planned} {ahead} today={day} onplan={() => store.setTab("plan")} />
  {:else if store.tab === "shop"}
    <ShopPanel
      {store}
      {cookings}
      {ahead}
      {snapshot}
      today={day}
      onplan={() => store.setTab("plan")}
    />
  {:else}
    <ShakesPanel {store} {planned} {cookings} today={day} />
  {/if}
</div>
