import { safeInsets, type Insets } from "../shared/safe";
import type { Rect } from "../shared/ui";

/** True when the phone is upright and the stage is turned 90° to play sideways. */
export function isTurned(): boolean {
  return window.innerHeight > window.innerWidth;
}

export function applyTurn(): void {
  document.body.classList.toggle("turned", isTurned());
}

/** A pointer position in stage coordinates (the stage may be turned 90°). */
export function toStage(clientX: number, clientY: number): { x: number; y: number } {
  return isTurned() ? { x: clientY, y: window.innerWidth - clientX } : { x: clientX, y: clientY };
}

/** Safe-area insets in stage coordinates (turned: the screen's top edge is the stage's left edge). */
export function stageInsets(): Insets {
  const s = safeInsets();
  return isTurned() ? { top: s.right, right: s.bottom, bottom: s.left, left: s.top } : s;
}

/** Slim top-left button strip: 🏠 and ⏸, then the progress bar. */
export function hudButtons(): { home: Rect; pause: Rect } {
  const ins = stageInsets();
  return { home: { x: 8 + ins.left, y: 6 + ins.top, w: 40, h: 40 }, pause: { x: 54 + ins.left, y: 6 + ins.top, w: 40, h: 40 } };
}

export function flagButton(h: number): Rect {
  const ins = stageInsets();
  return { x: 10 + ins.left, y: h - 70 - ins.bottom, w: 58, h: 58 };
}
