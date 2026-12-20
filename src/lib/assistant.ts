import type { Task } from "./types.ts";

/**
 * The Asystent (T18): Claude as a third "person" of the household. A task for it has "Asystent" in
 * the column "kto". Claude does it when asked (skill dom-planner) and fills the columns "wynik" (one
 * option per line) and "wiadomosc" (a message ready to send). The app only reads them. A task for
 * the Asystent has no time and no calendar event.
 */

export const ASSISTANT = "asst";
export const ASSISTANT_NAME = "Asystent";

export function forAssistant(task: Pick<Task, "who">): boolean {
  return task.who === ASSISTANT;
}

/** Claude has written something back. */
export function isReady(task: Pick<Task, "result" | "message">): boolean {
  return (task.result ?? "").trim() !== "" || (task.message ?? "").trim() !== "";
}

export interface AssistantCount {
  open: number;
  ready: number;
}

/** The open tasks of the Asystent and how many of them have a result. */
export function assistantCount(tasks: readonly Task[]): AssistantCount {
  const open = tasks.filter((task) => forAssistant(task) && !task.done);
  return { open: open.length, ready: open.filter(isReady).length };
}

/** "2 gotowe", else "1 czeka". */
export function assistantSummary({ open, ready }: AssistantCount): string {
  return ready > 0 ? `${ready} gotowe` : `${open} czeka`;
}

export interface ResultLine {
  title: string;
  details: string;
  link: string | null;
}

const PARTS = /\s+·\s+/;
const BULLET = /^[•*]\s+/;
const LINK = /^https?:\/\/\S+$/i;

/** "Hydro-Serwis · 4,9 · od 150 zł · https://..." -> the name, the rest, the link. */
function resultLine(line: string): ResultLine {
  const parts = line.replace(BULLET, "").split(PARTS);
  const last = parts[parts.length - 1];
  const link = LINK.test(last) ? last : null;
  const words = link && parts.length > 1 ? parts.slice(0, -1) : parts;
  return { title: words[0], details: words.slice(1).join(" · "), link };
}

/** The column "wynik": one option per line, parts split by " · ", a link at the end. */
export function resultLines(text: string | undefined): ResultLine[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map(resultLine);
}
