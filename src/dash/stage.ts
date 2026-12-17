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

/**
 * Lets a finger drag scroll `el` along the stage's own up/down direction (native scrolling follows the
 * screen, which is wrong when the stage is turned). A drag never counts as a tap on what is under it.
 */
export function dragScroll(el: HTMLElement): void {
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let dragging = false;
  let down = false;
  let moved = false;
  el.addEventListener("pointerdown", (e) => {
    down = true;
    moved = false;
    dragging = false;
    velocity = 0;
    startY = lastY = toStage(e.clientX, e.clientY).y;
    lastT = performance.now();
  });
  window.addEventListener("pointermove", (e) => {
    if (!down) return;
    const y = toStage(e.clientX, e.clientY).y;
    if (!dragging && Math.abs(y - startY) > 8) dragging = moved = true;
    if (!dragging) return;
    const now = performance.now();
    el.scrollTop -= y - lastY;
    velocity = (y - lastY) / Math.max(1, now - lastT);
    lastY = y;
    lastT = now;
  });
  const end = () => {
    if (!down) return;
    down = false;
    if (!dragging) return;
    // a little glide after letting go
    let v = velocity * 16;
    const glide = () => {
      if (Math.abs(v) < 0.5 || down) return;
      el.scrollTop -= v;
      v *= 0.92;
      requestAnimationFrame(glide);
    };
    requestAnimationFrame(glide);
  };
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  el.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
}
