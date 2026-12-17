import { ARENA, type World } from "./world";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export interface Rect { x: number; y: number; w: number; h: number; }

export function inRect(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function boostButton(w: number, h: number): Rect {
  return { x: w - 96, y: h - 120, w: 80, h: 80 };
}

export function drawHud(ctx: CanvasRenderingContext2D, world: World, w: number, h: number, boosting: boolean): void {
  const me = world.player;
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  if (me?.alive) {
    const rank = world.ranking().indexOf(me) + 1;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(me.score), 16, 44);
    ctx.font = `600 14px ${FONT}`;
    ctx.globalAlpha = 0.7;
    ctx.fillText(`length · rank ${rank}/${world.ranking().length} · ${me.kills} eaten`, 16, 66);
    ctx.globalAlpha = 1;
  }

  // leaderboard
  ctx.textAlign = "right";
  ctx.font = `700 13px ${FONT}`;
  world.ranking().slice(0, 5).forEach((s, i) => {
    ctx.fillStyle = s.isPlayer ? "#ffd166" : "rgba(255,255,255,0.75)";
    ctx.fillText(`${i + 1}. ${s.style.name}  ${s.score}`, w - 16, 30 + i * 18);
  });

  // minimap
  const mh = 110;
  const mw = (mh * ARENA.w) / ARENA.h;
  const mx = 16;
  const my = h - mh - 24;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(mx, my, mw, mh);
  for (const s of world.snakes) {
    if (!s.alive) continue;
    ctx.fillStyle = s.isPlayer ? "#ffd166" : "rgba(255,255,255,0.45)";
    const size = s.isPlayer ? 4 : 2 + Math.min(3, s.mass / 80);
    ctx.beginPath();
    ctx.arc(mx + (s.head.x / ARENA.w) * mw, my + (s.head.y / ARENA.h) * mh, size, 0, Math.PI * 2);
    ctx.fill();
  }

  if (me?.alive) {
    const b = boostButton(w, h);
    ctx.fillStyle = boosting ? "rgba(255,209,102,0.85)" : "rgba(255,255,255,0.15)";
    ctx.beginPath();
    ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = boosting ? "#141a2e" : "#fff";
    ctx.textAlign = "center";
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText("⚡", b.x + b.w / 2, b.y + b.h / 2 + 9);
  }
}

export interface OverlayButtons { primary: Rect; secondary: Rect | null; }

export function drawOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, lines: { title: string; big?: string; sub?: string; primary: string; secondary?: string }): OverlayButtons {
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
