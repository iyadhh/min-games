import type { Creature } from "./creature";
import type { Evolution } from "./rules";

export type Outline = "edible" | "danger" | null;

/** Rotates/flips the context so +x is the creature's nose. */
function orient(ctx: CanvasRenderingContext2D, c: Creature): void {
  ctx.translate(c.x, c.y);
  ctx.scale(c.facing, 1);
  const tilt = Math.atan2(c.vy, Math.abs(c.vx) + 0.001);
  ctx.rotate(Math.max(-0.9, Math.min(0.9, tilt)));
}

export function drawFish(ctx: CanvasRenderingContext2D, c: Creature, t: number, outline: Outline, lw: number): void {
  const s = c.species;
  const L = c.size * 2 * s.long;
  const H = c.size * 0.9;
  const wag = Math.sin(t / (90 - Math.min(50, Math.hypot(c.vx, c.vy) * 12)) + c.id) * H * 0.18;
  ctx.save();
  orient(ctx, c);
  // tail
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.4, 0);
  ctx.lineTo(-L * 0.68, -H * 0.5 + wag);
  ctx.lineTo(-L * 0.6, wag * 0.5);
  ctx.lineTo(-L * 0.68, H * 0.5 + wag);
  ctx.closePath();
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(L * 0.15, -H * 0.4);
  ctx.quadraticCurveTo(-L * 0.05, -H * 0.85, -L * 0.25, -H * 0.35);
  ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  g.addColorStop(0, s.body);
  g.addColorStop(0.55, s.body);
  g.addColorStop(1, s.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, L / 2, H / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline === "edible" ? "rgba(120,255,160,0.9)" : "rgba(255,70,90,0.95)";
    ctx.lineWidth = lw * (outline === "danger" ? 3 : 2.2);
    ctx.stroke();
  }
  if (s.stripes) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = s.stripes;
    for (const x of [L * 0.18, -L * 0.12]) ctx.fillRect(x - L * 0.05, -H, L * 0.09, H * 2);
    ctx.restore();
  }
  // eye
  const ex = L * 0.3;
  const ey = -H * 0.1;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(ex, ey, H * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(ex + H * 0.03, ey, H * 0.08, 0, Math.PI * 2);
  ctx.fill();
  if (c.mouth > 0) {
    ctx.fillStyle = "#2a0d12";
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.lineTo(L * 0.32, H * 0.08);
    ctx.lineTo(L * 0.5, H * 0.22);
    ctx.fill();
  }
  ctx.restore();
}

/** Glowing lures and spots for deep fish, drawn on top of the darkness. */
export function drawGlow(ctx: CanvasRenderingContext2D, c: Creature, t: number): void {
  const glow = c.species.glow;
  if (!glow) return;
  const L = c.size * 2 * c.species.long;
  const H = c.size * 0.9;
  ctx.save();
  orient(ctx, c);
  const pulse = 0.7 + 0.3 * Math.sin(t / 300 + c.id);
  ctx.fillStyle = glow;
  ctx.globalAlpha = 0.25 * pulse;
  ctx.beginPath();
  ctx.arc(L * 0.62, -H * 0.55, H * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = glow;
  ctx.lineWidth = Math.max(1, H * 0.05);
  ctx.beginPath();
  ctx.moveTo(L * 0.3, -H * 0.45);
  ctx.quadraticCurveTo(L * 0.5, -H * 0.9, L * 0.62, -H * 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L * 0.62, -H * 0.55, H * 0.12, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(L * (0.15 - i * 0.14), H * 0.25, H * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawJelly(ctx: CanvasRenderingContext2D, c: Creature, t: number): void {
  const r = c.size;
  const pulse = 1 + 0.08 * Math.sin(t / 200 + c.id);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.strokeStyle = "rgba(255,170,230,0.6)";
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.3, 0);
    for (let k = 1; k <= 6; k++) ctx.lineTo(i * r * 0.3 + Math.sin(t / 250 + k + i + c.id) * r * 0.15, k * r * 0.28);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r * pulse);
  g.addColorStop(0, "rgba(255,220,245,0.85)");
  g.addColorStop(1, "rgba(255,120,210,0.45)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * pulse, r * 0.75 / pulse, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawShark(ctx: CanvasRenderingContext2D, c: Creature, evo: Evolution, t: number, glow: string | null): void {
  const L = c.size * 3.2;
  const H = c.size * 1.15;
  const wag = Math.sin(t / 110) * H * 0.25;
  ctx.save();
  orient(ctx, c);
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 25; }
  ctx.fillStyle = evo.body;
  // tail
  ctx.beginPath();
  ctx.moveTo(-L * 0.4, 0);
  ctx.lineTo(-L * 0.62, -H * 0.85 + wag);
  ctx.lineTo(-L * 0.52, wag * 0.3);
  ctx.lineTo(-L * 0.6, H * 0.55 + wag);
  ctx.closePath();
  ctx.fill();
  // dorsal + pectoral fins
  ctx.beginPath();
  ctx.moveTo(L * 0.08, -H * 0.42);
  ctx.lineTo(-L * 0.08, -H * 1.1);
  ctx.lineTo(-L * 0.16, -H * 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(L * 0.12, H * 0.2);
  ctx.lineTo(-L * 0.06, H * 0.8);
  ctx.lineTo(-L * 0.02, H * 0.2);
  ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  g.addColorStop(0, evo.body);
  g.addColorStop(0.5, evo.body);
  g.addColorStop(0.62, evo.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.38, -H * 0.58, 0, -H * 0.5);
  ctx.quadraticCurveTo(-L * 0.3, -H * 0.42, -L * 0.45, -H * 0.08);
  ctx.lineTo(-L * 0.45, H * 0.08);
  ctx.quadraticCurveTo(-L * 0.3, H * 0.42, 0, H * 0.48);
  ctx.quadraticCurveTo(L * 0.38, H * 0.5, L * 0.5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (evo.stripes) {
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = H * 0.08;
    for (let i = 0; i < 5; i++) {
      const x = L * (0.05 - i * 0.09);
      ctx.beginPath();
      ctx.moveTo(x, -H * 0.45);
      ctx.lineTo(x - L * 0.03, -H * 0.12);
      ctx.stroke();
    }
  }
  // gills
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = Math.max(1, H * 0.04);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(L * (0.2 - i * 0.035), 0, H * 0.22, -0.9, 0.9);
    ctx.stroke();
  }
  // eye with a determined brow
  const ex = L * 0.33;
  const ey = -H * 0.14;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(ex, ey, H * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(ex + H * 0.03, ey + H * 0.01, H * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = evo.body;
  ctx.lineWidth = H * 0.07;
  ctx.beginPath();
  ctx.moveTo(ex - H * 0.16, ey - H * 0.2);
  ctx.lineTo(ex + H * 0.14, ey - H * 0.1);
  ctx.stroke();
  // mouth: a grin, or wide open with teeth while biting
  if (c.mouth > 0) {
    const open = Math.sin((c.mouth / 12) * Math.PI) * H * 0.35;
    ctx.fillStyle = "#3a0d16";
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.lineTo(L * 0.22, H * 0.12);
    ctx.lineTo(L * 0.47, H * 0.12 + open);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 3; i++) {
      const x = L * (0.44 - i * 0.07);
      ctx.beginPath();
      ctx.moveTo(x, H * 0.05);
      ctx.lineTo(x - H * 0.05, H * 0.16);
      ctx.lineTo(x - H * 0.1, H * 0.06);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = Math.max(1, H * 0.05);
    ctx.beginPath();
    ctx.moveTo(L * 0.44, H * 0.12);
    ctx.quadraticCurveTo(L * 0.34, H * 0.22, L * 0.24, H * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}
