<script lang="ts">
  import { app, type AddType, type OpenSheet } from "../lib/app.svelte.ts";
  import BottomSheet from "./BottomSheet.svelte";
  import BudgetForm from "./sheets/BudgetForm.svelte";
  import ChoreForm from "./sheets/ChoreForm.svelte";
  import EventForm from "./sheets/EventForm.svelte";
  import ExpenseForm from "./sheets/ExpenseForm.svelte";
  import ShopForm from "./sheets/ShopForm.svelte";
  import StatusForm from "./sheets/StatusForm.svelte";
  import TaskForm from "./sheets/TaskForm.svelte";

  const ADD_TYPES: { type: AddType; label: string }[] = [
    { type: "task", label: "Zadanie" },
    { type: "shop", label: "Zakup" },
    { type: "event", label: "Wydarzenie" },
    { type: "chore", label: "Obowiązek" },
    { type: "expense", label: "Wydatek" },
  ];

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
  const close = () => (app.sheet = null);
  const byId = <T extends { id: string }>(rows: T[], id: string) =>
    rows.find((row) => row.id === id);
</script>

{#if snapshot}
  <BottomSheet open={sheet !== null} title={sheet ? TITLES[sheet.kind] : ""} onclose={close}>
    {#if sheet?.kind === "add"}
      <div class="seg types" role="group" aria-label="Co dodajesz">
        {#each ADD_TYPES as option (option.type)}
          <button
            type="button"
            aria-pressed={sheet.type === option.type}
            onclick={() => (app.sheet = { kind: "add", type: option.type })}
          >
            {option.label}
          </button>
        {/each}
      </div>
      {#key sheet.type}
        {#if sheet.type === "task"}
          <TaskForm {snapshot} onDone={close} />
        {:else if sheet.type === "shop"}
          <ShopForm {snapshot} onDone={close} />
        {:else if sheet.type === "event"}
          <EventForm {snapshot} onDone={close} />
        {:else if sheet.type === "expense"}
          <ExpenseForm {snapshot} onDone={close} />
        {:else}
          <ChoreForm {snapshot} onDone={close} />
        {/if}
      {/key}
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

<style>
  .seg.types {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
  }

  .seg.types button {
    grid-column: span 2;
    white-space: nowrap;
  }

  .seg.types button:nth-child(n + 4) {
    grid-column: span 3;
  }
</style>
