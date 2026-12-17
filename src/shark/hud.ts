import { safeInsets } from "../shared/safe";
import { boostButton, drawBoostButton, drawHomeButton, drawMenuButton } from "../shared/ui";
import { POWER_ICON } from "./items";
import { depthMeters, zoneAt, ZONE_LABEL } from "./ocean";
import type { Camera } from "./render";
import { canEat, EVOLUTIONS, evolutionProgress } from "./rules";
import type { World } from "./world";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color = "#fff", align: CanvasTextAlign = "left"): void {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(0,20,40,0.45)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

/** Red arrows at the screen edge pointing at hunters coming for you. */
function drawThreats(ctx: CanvasRenderingContext2D, world: World, cam: Camera, w: number, h: number, t: number): void {
  const p = world.player;
  for (const f of world.fish) {
    if (!f.alive || f.kind !== "predator" || !canEat(f.size, p.size) || world.frenzy) continue;
    const sx = w / 2 + (f.x - cam.x) * cam.scale;
    const sy = h / 2 + (f.y - cam.y) * cam.scale;
    if (sx > 0 && sx < w && sy > 0 && sy < h) continue;
    if (Math.hypot(f.x - p.x, f.y - p.y) > 650) continue;
    const a = Math.atan2(sy - h / 2, sx - w / 2);
    const m = 30;
    const k = Math.min((w / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (h / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
    ctx.save();
    ctx.translate(w / 2 + Math.cos(a) * k, h / 2 + Math.sin(a) * k);
    ctx.rotate(a);
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t / 120);
    ctx.fillStyle = "#ff4d5e";
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-10, 12);
    ctx.fill();
    ctx.restore();
  }
}

export function drawHud(ctx: CanvasRenderingContext2D, world: World, cam: Camera, w: number, h: number, t: number): void {
  const p = world.player;
  drawThreats(ctx, world, cam, w, h, t);
  const { top: T, bottom: B } = safeInsets();
  ctx.save();
  ctx.translate(0, T);
  text(ctx, String(world.score), 16, 42, `800 30px ${FONT}`);
  const evo = world.evolution;
  text(ctx, EVOLUTIONS[evo].name, 16, 64, `700 14px ${FONT}`);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(16, 72, 120, 8);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(16, 72, 120 * evolutionProgress(p.size), 8);
  if (evo < EVOLUTIONS.length - 1) text(ctx, `next: ${EVOLUTIONS[evo + 1].name}`, 16, 96, `600 12px ${FONT}`, "rgba(255,255,255,0.8)");

  text(ctx, `${depthMeters(p.y)} m`, w - 16, 40, `800 20px ${FONT}`, "#fff", "right");
  text(ctx, ZONE_LABEL[zoneAt(p.y)], w - 16, 60, `600 13px ${FONT}`, "rgba(255,255,255,0.85)", "right");

  world.missions.forEach((m, i) => {
    const v = Math.min(m.goal, m.value(world.stats));
    const label = m.done ? `✓ ${m.text}` : m.goal > 1 ? `${m.text} (${v}/${m.goal})` : m.text;
    text(ctx, label, w - 16, 86 + i * 18, `600 13px ${FONT}`, m.done ? "#8dffb0" : "rgba(255,255,255,0.85)", "right");
  });

  if (world.combo.active(world.time)) {
    const c = Math.min(world.combo.count, 5);
    const size = 22 + c * 4 + Math.sin(t / 80) * 2;
    text(ctx, `x${c} COMBO`, w / 2, 165, `900 ${size}px ${FONT}`, ["#fff", "#fff", "#ffe066", "#ffb347", "#ff7b54", "#ff4d6d"][c]);
  }

  ctx.restore();
  let x = 16;
  for (const k of ["magnet", "speed", "frenzy"] as const) {
    const left = world.powers.ticks[k];
    if (left <= 0) continue;
    text(ctx, POWER_ICON[k], x + 14, h - 40 - B, `24px ${FONT}`, "#fff", "center");
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(x, h - 30 - B, (28 * left) / 480, 4);
    x += 40;
  }
  if (world.powers.shield) text(ctx, POWER_ICON.shield, x + 14, h - 40 - B, `24px ${FONT}`, "#fff", "center");

  if (world.banner) {
    ctx.globalAlpha = Math.min(1, world.banner.life * 2);
    text(ctx, world.banner.text, w / 2, h * 0.3, `900 30px ${FONT}`, "#ffe066", "center");
    if (world.banner.sub) text(ctx, world.banner.sub, w / 2, h * 0.3 + 26, `700 15px ${FONT}`, "#fff", "center");
    ctx.globalAlpha = 1;
  }
  drawBoostButton(ctx, boostButton(w, h), world.dash > 0, world.dashCharge);
  drawMenuButton(ctx, w);
  drawHomeButton(ctx, w);
}
