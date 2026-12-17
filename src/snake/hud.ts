import { boostButton, drawBoostButton, drawMenuButton } from "../shared/ui";
import { wrapX } from "./arena";
import { ARENA, type World } from "./world";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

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
    ctx.arc(mx + (wrapX(s.head.x) / ARENA.w) * mw, my + (s.head.y / ARENA.h) * mh, size, 0, Math.PI * 2);
    ctx.fill();
  }

  if (me?.alive) drawBoostButton(ctx, boostButton(w, h), boosting, 1);
  drawMenuButton(ctx, w);
}

