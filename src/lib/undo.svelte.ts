import { app } from "./app.svelte.ts";

/** How long the bar "Cofnij" stays after a tick or a delete. */
export const UNDO_MS = 5000;

let timer: ReturnType<typeof setTimeout> | undefined;
let last = 0;

/** Shows "text  Cofnij" for a few seconds; a newer offer replaces an older one. */
export function offerUndo(text: string, run: () => Promise<void>): void {
  clearTimeout(timer);
  last += 1;
  const id = last;
  app.undo = { id, text, run };
  timer = setTimeout(() => {
    if (app.undo?.id === id) app.undo = null;
  }, UNDO_MS);
}

/** The button "Cofnij": hides the bar and runs the undo once. */
export function takeUndo(): void {
  const offer = app.undo;
  clearTimeout(timer);
  app.undo = null;
  if (offer) void offer.run();
}
