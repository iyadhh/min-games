import type { Destination } from "./destinations";

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, color);
  g.addColorStop(1, "#0d0d12");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, inner: string, w: number): void {
  const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.6);
  g.addColorStop(0, inner);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, y - r * 2.6, w, r * 5.2);
}

/** Where a destination sits across the screen. */
export function artX(d: Destination, index: number, w: number): number {
  const centred = d.art === "sun" || d.art === "blackhole" || d.art === "galaxy" || d.art === "edge" || d.art === "belt" || d.art === "comets";
  return centred ? w / 2 : index % 2 ? w * 0.22 : w * 0.78;
}

/** Draws one destination of the Grand Tour at (x, y) with size r. */
export function drawDestination(ctx: CanvasRenderingContext2D, d: Destination, x: number, y: number, r: number, w: number, t: number): void {
  switch (d.art) {
    case "sun":
      glow(ctx, x, y, r, "rgba(255,220,120,0.9)", w);
      ball(ctx, x, y, r, d.color);
      break;
    case "banded":
      ball(ctx, x, y, r, d.color);
      ctx.strokeStyle = "rgba(120,60,30,0.35)";
      ctx.lineWidth = Math.max(2, r * 0.06);
      for (const k of [-0.4, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(x - r * 0.95, y + k * r); ctx.lineTo(x + r * 0.95, y + k * r); ctx.stroke(); }
      break;
    case "ringed":
      ball(ctx, x, y, r, d.color);
      ctx.strokeStyle = d.id === "uranus" ? "rgba(200,245,250,0.7)" : "rgba(240,220,170,0.8)";
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.8, r * (d.id === "uranus" ? 0.3 : 0.45), d.id === "uranus" ? 1.3 : -0.3, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case "belt":
      for (let i = 0; i < 40; i++) {
        const rx = x + (hash(i) - 0.5) * w * 1.2;
        const ry = y + (hash(i + 40) - 0.5) * r * 2.2;
        const rr = 3 + hash(i + 80) * r * 0.18;
        ctx.fillStyle = `hsl(30,${10 + hash(i + 5) * 15}%,${35 + hash(i + 9) * 25}%)`;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rr, rr * 0.75, hash(i) * 3 + t / 3000, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "comets":
      for (let i = 0; i < 14; i++) {
        const cx = x + (hash(i) - 0.5) * w * 1.1;
        const cy = y + (hash(i + 20) - 0.5) * r * 3;
        const tail = 30 + hash(i + 7) * r;
        const g = ctx.createLinearGradient(cx, cy, cx + tail, cy - tail * 0.5);
        g.addColorStop(0, "rgba(220,245,255,0.9)");
        g.addColorStop(1, "rgba(120,200,255,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + tail, cy - tail * 0.5);
        ctx.stroke();
        ctx.fillStyle = "#eaf8ff";
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case "twin":
      glow(ctx, x - r * 0.6, y, r * 0.6, "rgba(255,240,180,0.85)", w);
      ball(ctx, x - r * 0.6, y, r * 0.6, "#fff1b8");
      ball(ctx, x + r * 0.5, y + r * 0.3, r * 0.45, "#ffc27a");
      break;
    case "blackhole": {
      const spin = t / 1500;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.25);
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = `rgba(255,${150 + k * 30},${60 + k * 30},${0.75 - k * 0.2})`;
        ctx.lineWidth = r * (0.22 - k * 0.05);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (1.7 + k * 0.25), r * (0.42 + k * 0.06), 0, spin + k, spin + k + Math.PI * 1.85);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,200,120,0.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case "galaxy": {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t / 9000);
      for (let i = 0; i < 260; i++) {
        const arm = i % 2;
        const a = (i / 260) * Math.PI * 4 + arm * Math.PI;
        const dist = (i / 260) * r * 1.6;
        const px = Math.cos(a) * dist + (hash(i) - 0.5) * 12;
        const py = (Math.sin(a) * dist + (hash(i + 3) - 0.5) * 12) * 0.5;
        ctx.fillStyle = hash(i + 7) > 0.7 ? "rgba(255,220,240,0.9)" : "rgba(199,184,255,0.8)";
        ctx.fillRect(px, py, 2, 2);
      }
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.5);
      g.addColorStop(0, "rgba(255,250,230,1)");
      g.addColorStop(1, "rgba(199,184,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.5, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "edge": {
      const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
      const hue = (t / 20) % 360;
      for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, `hsla(${(hue + k * 55) % 360},90%,${70 - k * 6}%,${0.9 - k * 0.13})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, y - r * 2.4, w, r * 4.8);
      break;
    }
    default:
      ball(ctx, x, y, r, d.color);
  }
}
