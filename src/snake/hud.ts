import { safeInsets } from "../shared/safe";
import { boostButton, drawBoostButton, drawHomeButton, drawMenuButton } from "../shared/ui";
import { wrapX } from "./arena";
import { ARENA, type World } from "./world";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export function drawHud(ctx: CanvasRenderingContext2D, world: World, w: number, h: number, boosting: boolean): void {
  const me = world.player;
  const ins = safeInsets();
  const T = ins.top;
  const L = 16 + ins.left;
  ctx.textAlign = "left";
  ctx.fillStyle = "#fff";
  if (me?.alive) {
    const rank = world.ranking().indexOf(me) + 1;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(me.score), L, 44 + T);
    ctx.font = `600 14px ${FONT}`;
    ctx.globalAlpha = 0.7;
    ctx.fillText(`length · rank ${rank}/${world.ranking().length} · ${me.kills} eaten`, L, 66 + T);
    ctx.globalAlpha = 1;
  }

  // leaderboard
  ctx.textAlign = "right";
  ctx.font = `700 13px ${FONT}`;
  world.ranking().slice(0, 5).forEach((s, i) => {
    ctx.fillStyle = s.isPlayer ? "#ffd166" : "rgba(255,255,255,0.75)";
    ctx.fillText(`${i + 1}. ${s.style.name}  ${s.score}`, w - 16 - ins.right, 30 + T + i * 18);
  });

  // minimap
  // Kept clear of the home bar and rounded corners, and always fully on screen.
  const mh = Math.min(110, h * 0.16);
  const mw = (mh * ARENA.w) / ARENA.h;
  const mx = L;
  const my = Math.max(80 + T, h - mh - 30 - ins.bottom);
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
    ctx.arc(mx + (wrapX(s.head.x) / ARENA.w) * mw, my + (s.head.y / ARENA.h) * mh, size, 0, Math.PI * 2);
    ctx.fill();
  }

  if (me?.alive) drawBoostButton(ctx, boostButton(w, h), boosting, 1);
  drawMenuButton(ctx, w);
  drawHomeButton(ctx, w);
}

