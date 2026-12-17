/** The arena wraps around left/right (endless sideways); top and bottom are walls. */
export const ARENA = { w: 2400, h: 2600 };

/** Shortest horizontal difference a − b on the wrapped arena. */
export function wrapDx(dx: number): number {
  const w = ARENA.w;
  return dx - w * Math.round(dx / w);
}

/** x moved into [0, w). */
export function wrapX(x: number): number {
  return ((x % ARENA.w) + ARENA.w) % ARENA.w;
}

/** The copy of x closest to `ref` (for drawing near the camera). */
export function nearX(x: number, ref: number): number {
  return ref + wrapDx(x - ref);
}
