import { drawFish, drawGlow, drawJelly, drawShark, type Outline } from "./draw-fish";
import { POWER_ICON } from "./items";
import { OCEAN, waterColor } from "./ocean";
import { canEat, EVOLUTIONS, isDeadly } from "./rules";
import type { World } from "./world";

export interface Camera { x: number; y: number; scale: number; }

export function targetScale(w: number, h: number, size: number): number {
  return Math.min(1.6, Math.min(w, h * 0.7) / (220 + size * 9));
}

/** Cheap repeatable pseudo-random number for a grid cell. */
function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawBackground(ctx: CanvasRenderingContext2D, cam: Camera, w: number, h: number, t: number): void {
  const top = cam.y - h / 2 / cam.scale;
  const bottom = cam.y + h / 2 / cam.scale;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, waterColor(top + ((bottom - top) * i) / 6));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const surfaceY = h / 2 + (0 - cam.y) * cam.scale;
  if (surfaceY > 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, surfaceY);
    sky.addColorStop(0, "#8fd8ff");
    sky.addColorStop(1, "#d8f4ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, surfaceY);
  }
  // sun rays fade with depth
  const rayAlpha = Math.max(0, 0.12 * (1 - cam.y / 1600));
  if (rayAlpha > 0.005) {
    ctx.fillStyle = `rgba(255,255,230,${rayAlpha})`;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 0.19 + Math.sin(t / 5000 + i) * 0.03) * w * 1.4) - w * 0.1;
      ctx.beginPath();
      ctx.moveTo(x, Math.max(0, surfaceY));
      ctx.lineTo(x + w * 0.08, Math.max(0, surfaceY));
      ctx.lineTo(x - w * 0.15, h);
      ctx.lineTo(x - w * 0.3, h);
      ctx.fill();
    }
  }
}

function drawWorldDecor(ctx: CanvasRenderingContext2D, cam: Camera, halfW: number, halfH: number, t: number): void {
  // drifting specks ("marine snow")
  const cell = 110;
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let cx = Math.floor((cam.x - halfW) / cell); cx <= (cam.x + halfW) / cell; cx++) {
    for (let cy = Math.floor((cam.y - halfH) / cell); cy <= (cam.y + halfH) / cell; cy++) {
      if (cy < 0) continue;
      const x = (cx + hash(cx, cy)) * cell + Math.sin(t / 3000 + cx) * 10;
      const y = (cy + hash(cy, cx)) * cell + ((t / 60) % cell) * 0.3;
      ctx.fillRect(x, y, 2.2, 2.2);
    }
  }
  // waves at the surface
  if (cam.y - halfH < 40) {
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = Math.floor(cam.x - halfW); x <= cam.x + halfW; x += 20) {
      const y = Math.sin(x / 60 + t / 500) * 5;
      if (x === Math.floor(cam.x - halfW)) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // seabed with swaying kelp
  if (cam.y + halfH > OCEAN.h - 400) {
    ctx.fillStyle = "#2a2433";
    ctx.fillRect(cam.x - halfW, OCEAN.h, halfW * 2, 600);
    for (let i = Math.floor((cam.x - halfW) / 70); i <= (cam.x + halfW) / 70; i++) {
      const x = i * 70 + hash(i, 7) * 50;
      const tall = 80 + hash(i, 3) * 220;
      ctx.strokeStyle = hash(i, 5) > 0.5 ? "#1f5c45" : "#2c7a52";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x, OCEAN.h);
      for (let k = 1; k <= 8; k++) ctx.lineTo(x + Math.sin(t / 900 + k * 0.6 + i) * k * 3, OCEAN.h - (tall * k) / 8);
      ctx.stroke();
      ctx.fillStyle = "#3b3445";
      ctx.beginPath();
      ctx.ellipse(x + 30, OCEAN.h + 4, 20 + hash(i, 9) * 30, 14, 0, Math.PI, 0);
      ctx.fill();
    }
  }
}

export function render(ctx: CanvasRenderingContext2D, world: World, cam: Camera, w: number, h: number, t: number): void {
  drawBackground(ctx, cam, w, h, t);
  ctx.save();
  const shake = world.shake > 0.3 ? world.shake : 0;
  ctx.translate(w / 2 + (Math.random() - 0.5) * shake, h / 2 + (Math.random() - 0.5) * shake);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  const halfW = w / 2 / cam.scale + 80;
  const halfH = h / 2 / cam.scale + 80;
  const seen = (x: number, y: number, r: number) => Math.abs(x - cam.x) < halfW + r && Math.abs(y - cam.y) < halfH + r;
  drawWorldDecor(ctx, cam, halfW, halfH, t);

  ctx.fillStyle = "#ffb3c7";
  for (const k of world.krill) if (seen(k.x, k.y, 5)) ctx.fillRect(k.x - 2.5, k.y - 1.5, 5, 3);

  const p = world.player;
  const lw = 1 / cam.scale;
  for (const f of world.fish) {
    if (!f.alive || !seen(f.x, f.y, f.size * 3)) continue;
    if (f.kind === "jelly") { drawJelly(ctx, f, t); continue; }
    let outline: Outline = null;
    if (world.alive && !world.demo) {
      if (canEat(p.size, f.size, world.frenzy)) outline = "edible";
      else if (isDeadly(p.size, f.size, world.frenzy)) outline = "danger";
    }
    drawFish(ctx, f, t, outline, lw);
    if (f.kind === "golden" && Math.random() < 0.5) world.addBubble(f.x + (Math.random() - 0.5) * f.size, f.y, 1.5);
  }

  for (const g of world.gulps) drawFish(ctx, g, t, null, lw);

  for (const u of world.powerUps) {
    if (!seen(u.x, u.y, 40)) continue;
    const y = u.y + Math.sin(t / 400 + u.x) * 6;
    const r = 22 / Math.max(0.6, cam.scale);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2 * lw;
    ctx.beginPath();
    ctx.arc(u.x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = `${Math.round(r * 1.1)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(POWER_ICON[u.kind], u.x, y + r * 0.38);
  }

  if (world.alive && !world.demo && !(world.invuln > 0 && Math.floor(t / 100) % 2 === 0)) {
    drawShark(ctx, p, EVOLUTIONS[world.evolution], t, world.frenzy ? "#ffb347" : null);
    if (world.powers.shield) {
      ctx.strokeStyle = "rgba(160,230,255,0.8)";
      ctx.fillStyle = "rgba(160,230,255,0.12)";
      ctx.lineWidth = 3 * lw;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // The deep gets dark, except a pool of light around you.
  const dark = Math.max(0, Math.min(0.78, (cam.y - 2400) / 2600));
  if (dark > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.18, w / 2, h / 2, Math.max(w, h) * 0.65);
    g.addColorStop(0, "rgba(0,4,15,0)");
    g.addColorStop(1, `rgba(0,4,15,${dark})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  for (const f of world.fish) if (f.alive && seen(f.x, f.y, f.size * 3)) drawGlow(ctx, f, t);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.2 * lw;
  for (const b of world.bubbles) {
    if (!seen(b.x, b.y, 10)) continue;
    ctx.globalAlpha = Math.min(1, b.life * 1.5);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  for (const u of world.popups) {
    ctx.globalAlpha = Math.min(1, u.life * 2);
    ctx.font = `800 ${Math.round(20 / cam.scale)}px system-ui, sans-serif`;
    ctx.lineWidth = 5 * lw;
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.strokeText(u.text, u.x, u.y);
    ctx.fillStyle = u.color;
    ctx.fillText(u.text, u.x, u.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
