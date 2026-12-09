import { closesSheet } from "../lib/sheet-gesture.ts";

const SLIDE_OUT_MS = 160;

/**
 * Attach to the top of a bottom sheet (handle and title): dragging it down moves the sheet and
 * closes it on release, a tap on the dimmed page around the sheet closes it too.
 */
export function sheetDrag(top: HTMLElement): (() => void) | undefined {
  const dialog = top.closest("dialog");
  if (!dialog) return undefined;
  const sheet: HTMLDialogElement = dialog;
  let startY = 0;
  let startTime = 0;
  let distance = 0;
  let dragging = false;
  let downOutside = false;

  function shift(y: number) {
    sheet.style.transform = y > 0 ? `translateY(${y}px)` : "";
  }

  function down(event: PointerEvent) {
    if (event.button !== 0) return;
    dragging = true;
    startY = event.clientY;
    startTime = event.timeStamp;
    distance = 0;
    top.setPointerCapture(event.pointerId);
    sheet.classList.add("dragging");
  }

  function drag(event: PointerEvent) {
    if (!dragging) return;
    distance = Math.max(0, event.clientY - startY);
    shift(distance);
  }

  function release(event: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove("dragging");
    if (!closesSheet(distance, event.timeStamp - startTime, sheet.offsetHeight)) {
      shift(0);
      return;
    }
    shift(sheet.offsetHeight);
    setTimeout(() => {
      sheet.close();
      shift(0);
    }, SLIDE_OUT_MS);
  }

  function cancel() {
    dragging = false;
    sheet.classList.remove("dragging");
    shift(0);
  }

  function outside(event: MouseEvent): boolean {
    const box = sheet.getBoundingClientRect();
    return event.clientY < box.top || event.clientX < box.left || event.clientX > box.right;
  }

  function pressPage(event: PointerEvent) {
    downOutside = event.target === sheet && outside(event);
  }

  function tapPage(event: MouseEvent) {
    if (event.target === sheet && downOutside && outside(event)) sheet.close();
  }

  top.addEventListener("pointerdown", down);
  top.addEventListener("pointermove", drag);
  top.addEventListener("pointerup", release);
  top.addEventListener("pointercancel", cancel);
  sheet.addEventListener("pointerdown", pressPage);
  sheet.addEventListener("click", tapPage);
  return () => {
    top.removeEventListener("pointerdown", down);
    top.removeEventListener("pointermove", drag);
    top.removeEventListener("pointerup", release);
    top.removeEventListener("pointercancel", cancel);
    sheet.removeEventListener("pointerdown", pressPage);
    sheet.removeEventListener("click", tapPage);
  };
}
