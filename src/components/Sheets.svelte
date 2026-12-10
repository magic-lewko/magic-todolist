<script lang="ts">
  import { app, type OpenSheet } from "../lib/app.svelte.ts";
  import { localDateTime, today } from "../lib/dates.ts";
  import { choreStart, eventStart, expenseStart, shopStart } from "../lib/guess-forms.ts";
  import { taskDraftOf } from "../lib/guess-items.ts";
  import BottomSheet from "./BottomSheet.svelte";
  import QuickAdd from "./QuickAdd.svelte";
  import BudgetForm from "./sheets/BudgetForm.svelte";
  import ChoreForm from "./sheets/ChoreForm.svelte";
  import EventForm from "./sheets/EventForm.svelte";
  import ExpenseForm from "./sheets/ExpenseForm.svelte";
  import ShopForm from "./sheets/ShopForm.svelte";
  import StatusForm from "./sheets/StatusForm.svelte";
  import TaskForm from "./sheets/TaskForm.svelte";

  const TITLES: Record<OpenSheet["kind"], string> = {
    add: "Dodaj",
    task: "Zadanie",
    shop: "Produkt",
    chore: "Obowiązek",
    expense: "Wydatek",
    budget: "Limity budżetu",
    status: "Twój status",
  };

  const sheet = $derived(app.sheet);
  const snapshot = $derived(app.snapshot);
  const quick = $derived(sheet?.kind === "add" && !sheet.full);
  const close = () => (app.sheet = null);
  const byId = <T extends { id: string }>(rows: T[], id: string) =>
    rows.find((row) => row.id === id);
</script>

{#if snapshot}
  <BottomSheet
    open={sheet !== null}
    title={sheet ? TITLES[sheet.kind] : ""}
    bare={quick}
    onclose={close}
  >
    {#if sheet?.kind === "add" && !sheet.full}
      <QuickAdd {snapshot} hint={sheet.type} onDone={close} />
    {:else if sheet?.kind === "add"}
      {@const draft = sheet.draft}
      {@const context = {
        today: today(),
        now: localDateTime(new Date()).slice(11),
        household: snapshot.household,
        me: snapshot.me,
      }}
      {#if sheet.type === "task"}
        <TaskForm {snapshot} initial={draft && taskDraftOf(draft, context)} onDone={close} />
      {:else if sheet.type === "shop"}
        <ShopForm
          {snapshot}
          initial={draft && shopStart(draft, snapshot.household.sections)}
          onDone={close}
        />
      {:else if sheet.type === "event"}
        <EventForm {snapshot} initial={draft && eventStart(draft, context)} onDone={close} />
      {:else if sheet.type === "expense"}
        <ExpenseForm {snapshot} initial={draft && expenseStart(draft, context)} onDone={close} />
      {:else}
        <ChoreForm {snapshot} initial={draft && choreStart(draft, snapshot.me)} onDone={close} />
      {/if}
    {:else if sheet?.kind === "task"}
      {@const task = byId(snapshot.tasks, sheet.id)}
      {#if task}<TaskForm {snapshot} {task} onDone={close} />{/if}
    {:else if sheet?.kind === "shop"}
      {@const item = byId(snapshot.shopping, sheet.id)}
      {#if item}<ShopForm {snapshot} {item} onDone={close} />{/if}
    {:else if sheet?.kind === "chore"}
      {@const chore = byId(snapshot.chores, sheet.id)}
      {#if chore}<ChoreForm {snapshot} {chore} onDone={close} />{/if}
    {:else if sheet?.kind === "expense"}
      {@const expense = byId(snapshot.expenses, sheet.id)}
      {#if expense}<ExpenseForm {snapshot} {expense} onDone={close} />{/if}
    {:else if sheet?.kind === "budget"}
      <BudgetForm {snapshot} onDone={close} />
    {:else if sheet?.kind === "status"}
      <StatusForm {snapshot} onDone={close} />
    {/if}
  </BottomSheet>
{/if}
