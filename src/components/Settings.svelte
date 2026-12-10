<script lang="ts">
  import { setMode } from "../lib/actions.ts";
  import { app } from "../lib/app.svelte.ts";
  import { otherPerson } from "../lib/people.ts";
  import { connectWith, leaveSheet, perform, stamp } from "../lib/session.ts";
  import { THEME_CHOICES } from "../lib/theme.ts";
  import { theme } from "../lib/theme.svelte.ts";
  import type { Mode } from "../lib/types.ts";
  import { sheetDrag } from "./sheet-drag.ts";

  const MODES: { mode: Mode; label: string }[] = [
    { mode: "solo", label: "Tylko ja" },
    { mode: "duo", label: "We dwoje" },
  ];

  let dialog: HTMLDialogElement;
  let link = $state("");

  const me = $derived(
    app.snapshot?.household.people.find((person) => person.id === app.snapshot?.me),
  );

  $effect(() => {
    if (app.settingsOpen && !dialog.open) dialog.showModal();
    if (!app.settingsOpen && dialog.open) dialog.close();
  });

  const mode = $derived(app.snapshot?.household.mode);
  const partner = $derived(
    app.snapshot ? otherPerson(app.snapshot.household, app.snapshot.me) : null,
  );

  function pickMode(next: Mode) {
    if (next !== mode) void perform(setMode(next, stamp()));
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (await connectWith(link)) link = "";
  }
</script>

<dialog
  bind:this={dialog}
  class="sheet"
  aria-labelledby="settings-title"
  onclose={() => (app.settingsOpen = false)}
>
  <div class="sheet-top" {@attach sheetDrag}>
    <div class="grab" aria-hidden="true"></div>
    <h2 id="settings-title">Ustawienia</h2>
  </div>
  {#if app.source === "sheet"}
    <p class="lead">Połączono z arkuszem jako {me?.name ?? "?"}.</p>
  {:else}
    <p class="lead">Teraz działa tryb demo. Wklej link z arkusza: menu Dom, Linki do telefonów.</p>
  {/if}
  <form onsubmit={submit}>
    <label class="field">
      <span class="lbl">{app.source === "sheet" ? "Nowy link do arkusza" : "Link do arkusza"}</span>
      <input
        type="url"
        bind:value={link}
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        placeholder="https://magic-lewko.github.io/magic-todolist/#/polacz?…"
      />
    </label>
    {#if app.connectMessage}
      <p class="error" role="alert">{app.connectMessage}</p>
    {/if}
    <button class="btn" type="submit" disabled={!link.trim() || app.connecting}>
      {app.connecting ? "Łączę…" : "Połącz"}
    </button>
  </form>
  {#if app.source === "sheet"}
    <button class="btn-quiet" type="button" onclick={() => void leaveSheet()}>
      Rozłącz i wróć do demo
    </button>
  {/if}
  {#if mode}
    <div class="field mode">
      <span class="lbl" id="settings-mode">Kto korzysta z aplikacji</span>
      <div class="seg" role="group" aria-labelledby="settings-mode">
        {#each MODES as option (option.mode)}
          <button
            type="button"
            aria-pressed={mode === option.mode}
            onclick={() => pickMode(option.mode)}
          >
            {option.label}
          </button>
        {/each}
      </div>
      <p class="hint">
        {#if mode === "solo"}
          Bez statusu drugiej osoby, przypisywania zadań i rotacji obowiązków. Gdy ktoś do Ciebie
          dołączy, przełącz na „We dwoje”.
        {:else}
          Druga osoba: {partner?.name ?? "?"}. „Tylko ja” ukrywa jej dane, ale ich nie usuwa.
        {/if}
      </p>
    </div>
  {/if}
  <div class="field look">
    <span class="lbl" id="settings-look">Wygląd</span>
    <div class="seg" role="group" aria-labelledby="settings-look">
      {#each THEME_CHOICES as option (option.choice)}
        <button
          type="button"
          aria-pressed={theme.choice === option.choice}
          onclick={() => theme.choose(option.choice)}
        >
          {option.label}
        </button>
      {/each}
    </div>
    <p class="hint">Auto: jak w telefonie. Wybór zostaje na tym telefonie.</p>
  </div>
  <button class="btn-quiet" type="button" onclick={() => (app.settingsOpen = false)}>
    Zamknij
  </button>
</dialog>

<style>
  .mode,
  .look {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--line-2);
  }

  .mode .seg,
  .look .seg {
    margin-bottom: 0;
  }

  .hint {
    margin: 10px 2px 4px;
    color: var(--ink-3);
    font-size: 12.5px;
  }
</style>
