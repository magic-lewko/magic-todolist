<script lang="ts">
  import { app } from "../lib/app.svelte.ts";
  import { connectWith, leaveSheet } from "../lib/session.ts";

  let dialog: HTMLDialogElement;
  let link = $state("");

  const me = $derived(
    app.snapshot?.household.people.find((person) => person.id === app.snapshot?.me),
  );

  $effect(() => {
    if (app.settingsOpen && !dialog.open) dialog.showModal();
    if (!app.settingsOpen && dialog.open) dialog.close();
  });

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
  <div class="grab" aria-hidden="true"></div>
  <h2 id="settings-title">Ustawienia</h2>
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
  <button class="btn-quiet" type="button" onclick={() => (app.settingsOpen = false)}>
    Zamknij
  </button>
</dialog>

<style>
  .sheet {
    width: 100%;
    max-width: 480px;
    max-height: 90dvh;
    margin: auto auto 0;
    padding: 10px 18px calc(26px + env(safe-area-inset-bottom));
    border: 0;
    border-radius: 26px 26px 0 0;
    background: #fff;
    color: var(--ink);
  }

  .sheet::backdrop {
    background: rgb(23 40 42 / 0.35);
  }

  .grab {
    width: 40px;
    height: 5px;
    margin: 0 auto 14px;
    border-radius: 3px;
    background: var(--line);
  }

  h2 {
    margin: 0 0 4px;
    font: 600 20px var(--num);
  }

  .lead {
    margin: 0 0 14px;
    color: var(--ink-3);
    font-size: 13.5px;
  }

  .field {
    display: block;
  }

  .lbl {
    display: block;
    margin-bottom: 6px;
    color: var(--ink-3);
    font-size: 12.5px;
  }

  input {
    width: 100%;
    padding: 12px;
    border: 1px solid var(--line);
    border-radius: 12px;
    font: 15px var(--ui);
  }

  .error {
    margin: 10px 0 0;
    color: var(--danger);
    font-size: 13.5px;
  }

  .btn {
    width: 100%;
    margin-top: 16px;
    padding: 14px;
    border: 0;
    border-radius: 14px;
    background: var(--ink);
    color: #fff;
    font-weight: 600;
    font-size: 15.5px;
  }

  .btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .btn-quiet {
    width: 100%;
    margin-top: 10px;
    padding: 12px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: #fff;
    font-weight: 600;
  }
</style>
