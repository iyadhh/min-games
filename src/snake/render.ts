import type { Camera } from "./camera";
import { pelletRadius } from "./rules";
import type { Snake } from "./snake";
import { ARENA, type World } from "./world";

const BG = "#0d1222";
const FLOOR = "#18203a";

function drawSnake(ctx: CanvasRenderingContext2D, s: Snake, t: number): void {
  const r = s.radius;
  const pts = s.points;
  const n = pts.length;
  const taper = (i: number) => r * (i > n * 0.75 ? 0.6 + 0.4 * ((n - i) / (n * 0.25)) : 1);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let i = n - 1; i >= 0; i -= 2) {
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y + 3, taper(i), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = n - 1; i >= 0; i--) {
    ctx.fillStyle = Math.floor(i / 4) % 2 ? s.style.stripe : s.style.color;
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, taper(i), 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.boosting) {
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.sin(t / 60)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const h = pts[0];
  const ca = Math.cos(s.angle);
  const sa = Math.sin(s.angle);
  for (const side of [-1, 1]) {
    const ex = h.x + ca * r * 0.35 - sa * r * 0.45 * side;
    const ey = h.y + sa * r * 0.35 + ca * r * 0.45 * side;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(ex + ca * r * 0.14, ey + sa * r * 0.14, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderWorld(ctx: CanvasRenderingContext2D, world: World, cam: Camera, w: number, h: number, t: number): void {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-cam.x, -cam.y);
  const halfW = w / 2 / cam.scale + 60;
  const halfH = h / 2 / cam.scale + 60;
  const visible = (x: number, y: number) => Math.abs(x - cam.x) < halfW && Math.abs(y - cam.y) < halfH;

  ctx.fillStyle = FLOOR;
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 2;
  const g = 64;
  ctx.beginPath();
  for (let x = Math.max(0, Math.floor((cam.x - halfW) / g) * g); x <= Math.min(ARENA.w, cam.x + halfW); x += g) {
    ctx.moveTo(x, Math.max(0, cam.y - halfH));
    ctx.lineTo(x, Math.min(ARENA.h, cam.y + halfH));
  }
  for (let y = Math.max(0, Math.floor((cam.y - halfH) / g) * g); y <= Math.min(ARENA.h, cam.y + halfH); y += g) {
    ctx.moveTo(Math.max(0, cam.x - halfW), y);
    ctx.lineTo(Math.min(ARENA.w, cam.x + halfW), y);
  }
  ctx.stroke();
  ctx.strokeStyle = "#ff4d6d";
  ctx.lineWidth = 10;
  ctx.strokeRect(-5, -5, ARENA.w + 10, ARENA.h + 10);

  for (const p of world.pellets) {
    if (!visible(p.x, p.y)) continue;
    const pr = pelletRadius(p.value);
    const special = p.kind === "gold" || p.kind === "remains";
    const pulse = 1 + (special ? 0.4 : 0.25) * Math.sin(t / (special ? 140 : 250) + p.hue + p.x);
    ctx.fillStyle = p.kind === "gold" ? "rgba(255,215,0,0.35)" : `hsla(${p.hue},95%,65%,${special ? 0.35 : 0.22})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr * (special ? 2.8 : 2.2) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.kind === "gold" ? "#ffd700" : `hsl(${p.hue},95%,${special ? 72 : 68}%)`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
    ctx.fill();
    if (special) {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(p.x - pr * 0.3, p.y - pr * 0.3, pr * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.kind === "gold") {
      ctx.strokeStyle = "rgba(255,240,150,0.9)";
      ctx.lineWidth = 1.5;
      const a = t / 300 + p.x;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const ang = a + (k * Math.PI) / 2;
        ctx.moveTo(p.x + Math.cos(ang) * pr * 1.4, p.y + Math.sin(ang) * pr * 1.4);
        ctx.lineTo(p.x + Math.cos(ang) * pr * 2.3, p.y + Math.sin(ang) * pr * 2.3);
      }
      ctx.stroke();
    }
  }

  const order = world.snakes.filter((s) => s.alive).sort((a, b) => Number(a.isPlayer) - Number(b.isPlayer));
  for (const s of order) {
    const reach = s.points.length * s.spacing + s.radius;
    if (Math.abs(s.head.x - cam.x) > halfW + reach || Math.abs(s.head.y - cam.y) > halfH + reach) continue;
    drawSnake(ctx, s, t);
  }

  ctx.textAlign = "center";
  ctx.font = "700 13px system-ui, sans-serif";
  for (const s of order) {
    if (s.isPlayer || !visible(s.head.x, s.head.y)) continue;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText(s.style.name, s.head.x, s.head.y - s.radius - 8);
  }
  for (const p of world.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.font = "800 20px system-ui, sans-serif";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
