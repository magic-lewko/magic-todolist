/** A sheet dragged down by this share of its height closes when the finger lets go. */
export const CLOSE_SHARE = 0.25;

/** A quick flick closes a sheet too: at least this far, at least this fast (px per ms). */
export const FLICK_DISTANCE = 32;
export const FLICK_SPEED = 0.5;

/** Whether a sheet of `height` px, dragged down `distance` px in `ms` ms, closes on release. */
export function closesSheet(distance: number, ms: number, height: number): boolean {
  if (distance <= 0) return false;
  if (distance >= height * CLOSE_SHARE) return true;
  return distance >= FLICK_DISTANCE && distance / Math.max(ms, 1) >= FLICK_SPEED;
}
