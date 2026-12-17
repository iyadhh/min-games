import { safeInsets } from "./safe";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export interface Rect { x: number; y: number; w: number; h: number; }

export function inRect(r: Rect | null, x: number, y: number): boolean {
  return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Bottom-right action button (boost / dash). */
export function boostButton(w: number, h: number): Rect {
  const s = safeInsets();
  return { x: w - 96 - s.right, y: h - 120 - s.bottom, w: 80, h: 80 };
}

/** Top-centre pause/menu button. */
export function menuButton(w: number): Rect {
  return { x: w / 2 - 22, y: 10 + safeInsets().top, w: 44, h: 44 };
}

/** Home button (back to the list of games), left of the pause button. */
export function homeButton(w: number): Rect {
  return { x: w / 2 - 22 - 54, y: 10 + safeInsets().top, w: 44, h: 44 };
}

export function drawHomeButton(ctx: CanvasRenderingContext2D, w: number): void {
  const r = homeButton(w);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `18px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.fillText("🏠", r.x + r.w / 2, r.y + r.h / 2 + 6);
}

export function drawMenuButton(ctx: CanvasRenderingContext2D, w: number): void {
  const r = menuButton(w);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  ctx.fillRect(cx - 7, cy - 6, 4, 12);
  ctx.fillRect(cx + 3, cy - 6, 4, 12);
}

/** Round action button; `charge` 0..1 draws a recharge ring. */
export function drawBoostButton(ctx: CanvasRenderingContext2D, b: Rect, active: boolean, charge: number): void {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  ctx.fillStyle = active ? "rgba(255,209,102,0.85)" : "rgba(255,255,255,0.15)";
  ctx.beginPath();
  ctx.arc(cx, cy, b.w / 2, 0, Math.PI * 2);
  ctx.fill();
  if (charge < 1) {
    ctx.strokeStyle = "rgba(255,209,102,0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, b.w / 2 - 3, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = active ? "#141a2e" : charge < 1 ? "rgba(255,255,255,0.4)" : "#fff";
  ctx.textAlign = "center";
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText("⚡", cx, cy + 9);
}

export interface OverlayButtons { primary: Rect; secondary: Rect | null; }

export interface OverlayText { title: string; big?: string; sub?: string; primary: string; secondary?: string; }

export function drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, lines: OverlayText): OverlayButtons {
  ctx.fillStyle = "rgba(13,18,34,0.72)";
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  const cy = h / 2;
  ctx.font = `800 36px ${FONT}`;
  const fit = Math.min(36, (36 * (w - 32)) / ctx.measureText(lines.title).width);
  ctx.font = `800 ${Math.floor(fit)}px ${FONT}`;
  ctx.fillText(lines.title, w / 2, cy - 90);
  if (lines.big) { ctx.font = `800 56px ${FONT}`; ctx.fillText(lines.big, w / 2, cy - 20); }
  if (lines.sub) { ctx.font = `600 16px ${FONT}`; ctx.globalAlpha = 0.8; ctx.fillText(lines.sub, w / 2, cy + 14); ctx.globalAlpha = 1; }
  const primary = { x: w / 2 - 100, y: cy + 44, w: 200, h: 56 };
  ctx.fillStyle = "#fb8500";
  roundRect(ctx, primary, 28);
  ctx.fillStyle = "#fff";
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText(lines.primary, w / 2, primary.y + 36);
  let secondary: Rect | null = null;
  if (lines.secondary) {
    secondary = { x: w / 2 - 100, y: cy + 112, w: 200, h: 48 };
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    roundRect(ctx, secondary, 24);
    ctx.fillStyle = "#fff";
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText(lines.secondary, w / 2, secondary.y + 31);
  }
  return { primary, secondary };
}

function roundRect(ctx: CanvasRenderingContext2D, r: Rect, rad: number): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, rad);
  ctx.fill();
}
