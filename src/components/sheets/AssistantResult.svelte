<script lang="ts">
  import { isReady, resultLines } from "../../lib/assistant.ts";
  import type { Task } from "../../lib/types.ts";

  let { task }: { task: Task } = $props();

  const COPIED_FOR_MS = 2500;
  const lines = $derived(resultLines(task.result));
  const message = $derived((task.message ?? "").trim());
  let copied = $state<"" | "ok" | "error">("");

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(message);
      copied = "ok";
    } catch {
      copied = "error";
    }
    setTimeout(() => (copied = ""), COPIED_FOR_MS);
  }
</script>

{#snippet text(title: string, details: string)}
  <span>
    <b>{title}</b>
    {#if details}<small>{details}</small>{/if}
  </span>
{/snippet}

<section class="from" aria-label="Od Asystenta">
  {#if !isReady(task)}
    <p class="wait">Czeka na Asystenta. W Claude napisz: „zrób zadania Asystenta”.</p>
  {:else}
    {#if lines.length > 0}
      <span class="lbl">Od Asystenta</span>
      <ul class="group">
        {#each lines as line, index (index)}
          <li>
            {#if line.link}
              <a class="gr" href={line.link} target="_blank" rel="noopener noreferrer">
                {@render text(line.title, line.details)}
                <svg class="chev" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </a>
            {:else}
              <div class="gr">{@render text(line.title, line.details)}</div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if message}
      <span class="lbl">Gotowa wiadomość</span>
      <p class="msg">{message}</p>
      <button class="btn" type="button" onclick={copy}>
        {copied === "ok" ? "Skopiowano" : "Kopiuj wiadomość"}
      </button>
      {#if copied === "error"}
        <p class="error">Nie udało się skopiować. Zaznacz tekst i skopiuj ręcznie.</p>
      {/if}
    {/if}
  {/if}
</section>

<style>
  .from {
    margin-top: 14px;
  }

  .wait {
    margin: 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--surface-2);
    color: var(--ink-2);
    font-size: 15px;
  }

  .group {
    margin: 0 0 14px;
    padding: 0;
    list-style: none;
    border-radius: 12px;
    background: var(--surface-2);
  }

  .group li + li {
    border-top: 1px solid var(--line);
  }

  .gr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 11px 14px;
    color: var(--ink);
    text-decoration: none;
  }

  .gr b {
    display: block;
    font-size: 15.5px;
    font-weight: 600;
    line-height: 1.3;
  }

  .gr small {
    display: block;
    margin-top: 2px;
    color: var(--ink-2);
    font-size: 13px;
    line-height: 1.35;
  }

  .msg {
    margin: 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: var(--surface-2);
    font-size: 15px;
    line-height: 1.45;
    white-space: pre-wrap;
    -webkit-user-select: text;
    user-select: text;
  }

  .btn {
    margin-top: 12px;
  }
</style>
