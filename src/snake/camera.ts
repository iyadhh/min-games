export interface Camera { x: number; y: number; scale: number; }

/** Zooms out slowly as the snake gets thicker. */
export function targetScale(screenW: number, screenH: number, radius: number): number {
  const view = 380 + radius * 14;
  return Math.min(1.5, Math.min(screenW, screenH * 0.7) / view);
}

export function follow(cam: Camera, x: number, y: number, scale: number): void {
  cam.x += (x - cam.x) * 0.2;
  cam.y += (y - cam.y) * 0.2;
  cam.scale += (scale - cam.scale) * 0.03;
}
