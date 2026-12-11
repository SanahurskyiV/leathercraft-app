// Pure helpers of the photo viewer (the product page's large photos), kept apart from React so they are
// unit-tested in the node environment.

/** The photo `delta` steps away from `index`, wrapping round both ends. */
export function step(index: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return (((index + delta) % total) + total) % total;
}

export type ViewerKeyAction = "previous" | "next" | "first" | "last";

/** What a key pressed inside the open viewer does (Esc and Tab are handled separately). */
export function keyAction(key: string): ViewerKeyAction | undefined {
  switch (key) {
    case "ArrowLeft":
      return "previous";
    case "ArrowRight":
      return "next";
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return undefined;
  }
}

/** The photo a key action leads to. */
export function applyKey(action: ViewerKeyAction, index: number, total: number): number {
  switch (action) {
    case "previous":
      return step(index, -1, total);
    case "next":
      return step(index, 1, total);
    case "first":
      return 0;
    case "last":
      return Math.max(0, total - 1);
  }
}

/** A horizontal swipe of at least this many CSS pixels steps to the next or previous photo. */
export const SWIPE_MIN = 50;

/** The step a finished swipe makes: -1 (finger moved right, previous photo), 1, or 0. */
export function swipeStep(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy)) return 0;
  return dx > 0 ? -1 : 1;
}
