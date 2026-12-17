import { BLOCK, H, SPIKE_DOWN, SPIKE_SMALL, SPIKE_UP, type Level } from "./level";
import type { Player } from "./physics";

export const COLORS = ["#ffd60a", "#3ae374", "#4cc9f0", "#ff4d6d", "#c77dff", "#ff9f1c"];
export const FACES = 4;

export interface View { w: number; h: number; T: number; floorY: number; camX: number; }

/** Sideways screens show the whole level height with a long view ahead; the player sits a quarter in. */
export function makeView(w: number, h: number, px: number, top = 0, bottom = 0): View {
  if (w > h) {
    const floorY = h - Math.max(34, bottom + 24);
    const T = Math.min((floorY - top - 52) / H, w / 12);
    return { w, h, T, floorY, camX: px - (w / T) * 0.25 };
  }
  const T = Math.min(w / 9.5, (h * 0.6) / H);
  return { w, h, T, floorY: Math.min(h * 0.72, h - 150), camX: px - 2.7 };
}

const sx = (v: View, x: number) => (x - v.camX) * v.T;
const sy = (v: View, y: number) => v.floorY - y * v.T;

interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number; }

export class Fx {
  parts: Particle[] = [];
  burst(x: number, y: number, color: string, n = 40): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 9;
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color: Math.random() < 0.6 ? color : "#ffffff", size: 0.08 + Math.random() * 0.18 });
    }
  }
  trail(p: Player, color: string): void {
    if (Math.random() < 0.6) this.parts.push({ x: p.x + 0.1, y: p.y + (p.grav === 1 ? 0.1 : 0.9), vx: -3 - Math.random() * 2, vy: (Math.random() - 0.3) * 2 * p.grav, life: 0.6, color, size: 0.08 + Math.random() * 0.08 });
  }
  update(dt: number): void {
    for (const q of this.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 12 * dt; q.life -= dt * 1.6; }
    this.parts = this.parts.filter((q) => q.life > 0);
  }
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

export function drawWorld(ctx: CanvasRenderingContext2D, v: View, lv: Level, p: Player, beat: number, t: number, attempt: number): void {
  const { w, h, T } = v;
  const hue = (lv.hue + p.x * 0.4) % 360;
  const pulse = Math.max(0, 1 - beat * 3);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `hsl(${hue},70%,${10 + pulse * 4}%)`);
  g.addColorStop(1, `hsl(${(hue + 40) % 360},80%,${22 + pulse * 6}%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // parallax shapes far behind
  for (let i = 0; i < 14; i++) {
    const size = (1.5 + hash(i) * 3) * T;
    const x = ((hash(i + 20) * w * 3 - v.camX * T * 0.15) % (w + size * 2) + w + size * 2) % (w + size * 2) - size;
    const y = hash(i + 40) * (v.floorY - size);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t / 4000 + i);
    ctx.strokeStyle = `hsla(${(hue + i * 25) % 360},90%,70%,${0.08 + pulse * 0.08})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // ceiling and floor
  const ceil = sy(v, H);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(0, 0, w, ceil);
  ctx.fillStyle = `hsl(${hue},60%,8%)`;
  ctx.fillRect(0, v.floorY, w, h - v.floorY);
  ctx.strokeStyle = `hsl(${hue},100%,${70 + pulse * 20}%)`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, v.floorY);
  ctx.lineTo(w, v.floorY);
  ctx.moveTo(0, ceil);
  ctx.lineTo(w, ceil);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let x = Math.floor(v.camX); x < v.camX + w / T + 1; x++) {
    ctx.beginPath();
    ctx.moveTo(sx(v, x), v.floorY);
    ctx.lineTo(sx(v, x) - T * 0.6, h);
    ctx.stroke();
  }

  // finish line
  const fx = sx(v, lv.w - 1);
  if (fx < w) {
    for (let y = 0; y < H; y++) for (let k = 0; k < 2; k++) {
      ctx.fillStyle = (y + k) % 2 ? "#fff" : "#111";
      ctx.fillRect(fx + k * T * 0.25, sy(v, y + 1), T * 0.25, T);
    }
  }

  // tiles
  const neon = `hsl(${hue},100%,${68 + pulse * 15}%)`;
  for (let x = Math.floor(v.camX) - 1; x < v.camX + w / T + 1; x++) {
    if (x < 0 || x >= lv.w) continue;
    for (let y = 0; y < H; y++) {
      const tile = lv.tiles[y * lv.w + x];
      if (!tile) continue;
      const X = sx(v, x);
      const Y = sy(v, y + 1);
      if (tile === BLOCK) {
        ctx.fillStyle = "rgba(5,8,25,0.85)";
        ctx.fillRect(X, Y, T, T);
        ctx.strokeStyle = neon;
        ctx.lineWidth = 2;
        ctx.strokeRect(X + 1, Y + 1, T - 2, T - 2);
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.strokeRect(X + T * 0.28, Y + T * 0.28, T * 0.44, T * 0.44);
      } else {
        const up = tile !== SPIKE_DOWN;
        const ht = tile === SPIKE_SMALL ? 0.45 : 1;
        ctx.fillStyle = "rgba(5,8,25,0.9)";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (up) {
          ctx.moveTo(X + T * 0.08, Y + T);
          ctx.lineTo(X + T / 2, Y + T * (1 - ht) + 2);
          ctx.lineTo(X + T * 0.92, Y + T);
        } else {
          ctx.moveTo(X + T * 0.08, Y);
          ctx.lineTo(X + T / 2, Y + T - 2);
          ctx.lineTo(X + T * 0.92, Y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        void SPIKE_UP;
      }
    }
  }

  // pads, rings, portals
  for (let x = Math.floor(v.camX) - 1; x < v.camX + w / T + 1; x++) {
    if (x < 0 || x >= lv.w) continue;
    for (const id of lv.byCol[x]) {
      const o = lv.objs[id];
      const X = sx(v, o.x) + T / 2;
      const used = p.used[id];
      if (o.kind === "pad") {
        ctx.fillStyle = used ? "rgba(255,214,10,0.4)" : "#ffd60a";
        ctx.beginPath();
        ctx.ellipse(X, sy(v, o.y), T * 0.42, T * 0.2, 0, Math.PI, 0);
        ctx.fill();
      } else if (o.kind === "ring") {
        const r = T * (0.38 + 0.06 * Math.sin(t / 120));
        ctx.strokeStyle = used ? "rgba(255,214,10,0.35)" : "#ffd60a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(X, sy(v, o.y + 0.5), r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,214,10,0.18)";
        ctx.fill();
      } else {
        const color = { gravity: "#38bdf8", normal: "#facc15", fly: "#f472b6", cube: "#4ade80", slow: "#fb923c", mid: "#60a5fa", fast: "#4ade80" }[o.kind];
        const Y = sy(v, o.y + 0.5);
        ctx.strokeStyle = color;
        ctx.lineWidth = 5;
        ctx.globalAlpha = used ? 0.45 : 1;
        ctx.beginPath();
        ctx.ellipse(X, Y, T * 0.32, T * 1.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = `900 ${Math.round(T * 0.5)}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        const icon = { gravity: "⇅", normal: "⇅", fly: "✈", cube: "■", slow: "‹", mid: "›", fast: "»" }[o.kind];
        ctx.fillText(icon, X, Y + T * 0.18);
        ctx.globalAlpha = 1;
      }
    }
  }

  // "Attempt N" floating at the start of the level
  const ax = sx(v, 4);
  if (ax > -w) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = `900 ${Math.round(T * 0.8)}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(`Attempt ${attempt}`, ax, sy(v, 4.5));
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, v: View, p: Player, color: string, face: number): void {
  const T = v.T;
  const cx = sx(v, p.x + 0.5);
  const cy = sy(v, p.y + 0.5);
  ctx.save();
  ctx.translate(cx, cy);
  if (p.mode === "fly") {
    ctx.rotate(p.rot);
    ctx.fillStyle = "#1b1f3a";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(T * 0.7, 0);
    ctx.lineTo(-T * 0.6, T * 0.42 * p.grav);
    ctx.lineTo(-T * 0.35, 0);
    ctx.lineTo(-T * 0.6, -T * 0.42 * p.grav);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(-T * 0.18, -T * 0.42 * p.grav - (p.grav === 1 ? 0 : T * 0.3), T * 0.3, T * 0.3);
    ctx.restore();
    return;
  }
  ctx.rotate(-p.rot);
  const s = T * 0.92;
  ctx.fillStyle = color;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = "#111";
  switch (face) {
    case 0: // eyes
      ctx.fillRect(-s * 0.26, -s * 0.16, s * 0.16, s * 0.2);
      ctx.fillRect(s * 0.1, -s * 0.16, s * 0.16, s * 0.2);
      ctx.fillRect(-s * 0.2, s * 0.18, s * 0.4, s * 0.08);
      break;
    case 1: // visor
      ctx.fillRect(-s * 0.32, -s * 0.18, s * 0.64, s * 0.2);
      ctx.fillStyle = "#fff";
      ctx.fillRect(s * 0.12, -s * 0.14, s * 0.12, s * 0.08);
      break;
    case 2: // inner squares
      ctx.strokeStyle = "#111";
      ctx.strokeRect(-s * 0.25, -s * 0.25, s * 0.5, s * 0.5);
      ctx.fillRect(-s * 0.1, -s * 0.1, s * 0.2, s * 0.2);
      break;
    default: // smile
      ctx.beginPath();
      ctx.arc(-s * 0.16, -s * 0.12, s * 0.07, 0, Math.PI * 2);
      ctx.arc(s * 0.16, -s * 0.12, s * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.22, 0.2, Math.PI - 0.2);
      ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, v: View, fx: Fx): void {
  for (const q of fx.parts) {
    ctx.globalAlpha = Math.max(0, q.life);
    ctx.fillStyle = q.color;
    const s = q.size * v.T;
    ctx.fillRect(sx(v, q.x) - s / 2, sy(v, q.y) - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}
