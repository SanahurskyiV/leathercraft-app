// Pure helpers of the photo viewer (the product page's zoom), kept apart from React so they are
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

/** How much closer a tap on the photo brings it (to look at the leather and the stitching). */
export const ZOOM = 2.5;

/** The point of the photo the zoom is centred on, in percent of its width and height. */
export type Origin = { x: number; y: number };

export const CENTRE: Origin = { x: 50, y: 50 };

/** A step of the arrow keys while zoomed in, in percent of the photo. */
export const PAN_STEP = 10;

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/** The point under the pointer, in percent of the photo's (unscaled) box. */
export function originAt(
  clientX: number,
  clientY: number,
  box: { left: number; top: number; width: number; height: number },
): Origin {
  if (box.width <= 0 || box.height <= 0) return CENTRE;
  return { x: clamp(((clientX - box.left) / box.width) * 100), y: clamp(((clientY - box.top) / box.height) * 100) };
}

/**
 * The origin after a finger dragged the zoomed photo by (dx, dy) CSS pixels: the photo follows
 * the finger, so the origin moves the other way, and never past the photo's edges.
 */
export function pan(
  origin: Origin,
  dx: number,
  dy: number,
  size: { width: number; height: number },
  scale = ZOOM,
): Origin {
  const span = (scale - 1) / 100;
  if (span <= 0 || size.width <= 0 || size.height <= 0) return origin;
  return { x: clamp(origin.x - dx / (span * size.width)), y: clamp(origin.y - dy / (span * size.height)) };
}

/** The origin after an arrow key while zoomed in (look left, right, up or down), else undefined. */
export function panKey(origin: Origin, key: string): Origin | undefined {
  switch (key) {
    case "ArrowLeft":
      return { ...origin, x: clamp(origin.x - PAN_STEP) };
    case "ArrowRight":
      return { ...origin, x: clamp(origin.x + PAN_STEP) };
    case "ArrowUp":
      return { ...origin, y: clamp(origin.y - PAN_STEP) };
    case "ArrowDown":
      return { ...origin, y: clamp(origin.y + PAN_STEP) };
    default:
      return undefined;
  }
}
