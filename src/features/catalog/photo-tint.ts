import type { CSSProperties } from "react";

/** Sets a photo's average colour for the `bg-photo-tint` plate (globals.css); none when unmeasured. */
export function photoTint(tint: string | undefined): CSSProperties | undefined {
  return tint ? ({ "--photo-tint": tint } as CSSProperties) : undefined;
}
