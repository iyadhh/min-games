import { DESTINATIONS } from "./destinations";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function mix(a: number[], b: number[], t: number): number[] {
  return a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
}

/** Sky colour by altitude (km): blue → deep blue → black, warming near the Sun. */
function skyRgb(alt: number, p: number): number[] {
  const stops: [number, number[]][] = [[0, [125, 200, 250]], [12, [61, 123, 217]], [35, [27, 45, 107]], [70, [9, 13, 36]], [110, [3, 4, 12]]];
  let c = stops[stops.length - 1][1];
  for (let i = 1; i < stops.length; i++) {
    if (alt <= stops[i][0]) { c = mix(stops[i - 1][1], stops[i][1], (alt - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); break; }
  }
  return p > 8 ? mix(c, [60, 22, 8], (p - 8) / 2) : c;
}

/** Visual scroll speed (px per second) for a real speed (m/s): always visible, never absurd. */
export function visualSpeed(v: number): number {
  return 900 * Math.log10(1 + Math.max(0, v) / 300);
}

interface Streak { x: number; y: number; k: number; }

/** Everything behind the rocket. One continuous scene from the pad to the Sun. */
export class Backdrop {
  travel = 0;
  private streaks: Streak[] = [];

  constructor(private w: number, private h: number, private base: number) {
    for (let i = 0; i < 30; i++) this.streaks.push({ x: Math.random() * w, y: Math.random() * h, k: 0.6 + Math.random() });
  }

  update(dt: number, v: number): void {
    const vs = visualSpeed(v);
    this.travel += vs * dt;
    for (const s of this.streaks) {
      s.y += vs * s.k * dt * 1.4;
      if (s.y > this.h + 160) { s.y = -Math.random() * 200; s.x = Math.random() * this.w; s.k = 0.6 + Math.random(); }
    }
  }

  /** alt = km above the ground (continuous, also in space), p = progress, v = m/s. */
  draw(ctx: CanvasRenderingContext2D, alt: number, p: number, v: number, t: number): void {
    const { w, h } = this;
    const c = skyRgb(alt, p);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgb(${c.map((x) => Math.round(x * 0.75)).join(",")})`);
    g.addColorStop(1, `rgb(${c.map(Math.round).join(",")})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    this.drawStars(ctx, alt, v);
    if (p > 8) this.drawSunGlow(ctx, p);
    this.drawPlanets(ctx, p);
    this.drawEarth(ctx, alt, t);
    this.drawClouds(ctx, alt, t);
    this.drawStreaks(ctx, alt, v);
  }

  private drawStars(ctx: CanvasRenderingContext2D, alt: number, v: number): void {
    const a = Math.max(0, Math.min(1, (alt - 18) / 60));
    if (a <= 0) return;
    const vs = visualSpeed(v);
    const layers: [number, number, number][] = [[0.04, 70, 1], [0.15, 45, 1.4], [0.4, 25, 2]];
    layers.forEach(([speed, n, size], li) => {
      const len = li === 2 && alt > 90 ? Math.min(120, vs * 0.06) : 0;
      ctx.fillStyle = `rgba(255,255,255,${a * (0.5 + li * 0.2)})`;
      ctx.strokeStyle = `rgba(210,230,255,${a * 0.8})`;
      ctx.lineWidth = size * 0.8;
      for (let i = 0; i < n; i++) {
        const x = hash(i + li * 1000) * this.w;
        const y = (hash(i + 500 + li * 1000) * (this.h + 200) + this.travel * speed) % (this.h + 200) - 100;
        if (len > 3) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y - len);
          ctx.stroke();
        } else ctx.fillRect(x, y, size, size);
      }
    });
  }

  /** Ground → curved horizon → blue planet shrinking behind you. */
  private drawEarth(ctx: CanvasRenderingContext2D, alt: number, t: number): void {
    const { w, h, base } = this;
    if (alt > 3e6) return;
    const settle = h - 70 - base;
    let top = base + 4 + settle * (1 - Math.exp(-alt / (settle / 70)));
    if (alt > 30000) top += 140 * Math.log10(alt / 30000);
    const R = (w * 30) / (1 + alt / 6) + w * 0.42 / (1 + alt / 25000);
    const cy = top + R;
    if (cy - R > h + 20) return;
    const land = Math.max(0, 1 - alt / 60);
    const sea = ctx.createRadialGradient(w / 2 - R * 0.3, cy - R * 0.4, R * 0.1, w / 2, cy, R);
    sea.addColorStop(0, "#5fb0ff");
    sea.addColorStop(1, "#123d8a");
    ctx.fillStyle = sea;
    ctx.beginPath();
    ctx.arc(w / 2, cy, R, 0, Math.PI * 2);
    ctx.fill();
    // continents and cloud swirls once you can see the planet
    const detail = Math.max(0, Math.min(1, (alt - 300) / 3000));
    if (detail > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, cy, R, 0, Math.PI * 2);
      ctx.clip();
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 3 === 0 ? `rgba(255,255,255,${0.5 * detail})` : `rgba(76,160,90,${0.9 * detail})`;
        ctx.beginPath();
        ctx.ellipse(w / 2 + (hash(i) - 0.5) * R * 1.6, cy - R * (0.2 + hash(i + 9) * 0.7), R * (0.12 + hash(i + 3) * 0.2), R * (0.06 + hash(i + 4) * 0.1), hash(i + 5) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (land > 0) {
      ctx.fillStyle = `rgba(70,140,75,${land})`;
      ctx.beginPath();
      ctx.arc(w / 2, cy, R, 0, Math.PI * 2);
      ctx.fill();
      this.drawLaunchSite(ctx, top, alt);
    }
    // thin glowing atmosphere around the planet
    const glow = Math.min(1, alt / 40);
    if (glow > 0) {
      ctx.strokeStyle = `rgba(140,200,255,${0.55 * glow})`;
      ctx.lineWidth = Math.max(2, Math.min(14, R * 0.04));
      ctx.beginPath();
      ctx.arc(w / 2, cy, R + ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    void t;
  }

  /** Pad, tower and trees: on the ground, shrinking away as you climb. */
  private drawLaunchSite(ctx: CanvasRenderingContext2D, ground: number, alt: number): void {
    const s = Math.max(0, 1 - alt / 6);
    if (s <= 0 || ground > this.h + 10) return;
    const { w } = this;
    ctx.save();
    ctx.translate(w / 2, ground);
    ctx.scale(s, s);
    ctx.fillStyle = "#2f6e3a";
    for (let i = -6; i <= 6; i++) {
      if (Math.abs(i) < 2) continue;
      const x = i * 34 + hash(i) * 10;
      ctx.beginPath();
      ctx.moveTo(x - 10, 0);
      ctx.lineTo(x, -26 - hash(i + 4) * 18);
      ctx.lineTo(x + 10, 0);
      ctx.fill();
    }
    ctx.fillStyle = "#555b6e";
    ctx.fillRect(-64, -4, 128, 10);
    ctx.fillStyle = "#ffd60a";
    for (let x = -64; x < 64; x += 16) ctx.fillRect(x, 6, 8, 3);
    ctx.strokeStyle = "#7a8299";
    ctx.lineWidth = 2;
    ctx.strokeRect(44, -170, 14, 166);
    ctx.restore();
  }

  /** Cloud layers at real altitudes: they rush past as you climb. */
  private drawClouds(ctx: CanvasRenderingContext2D, alt: number, t: number): void {
    if (alt > 25) return;
    const px = 75;
    for (let i = 0; i < 46; i++) {
      const ca = 1.2 + i * 0.3;
      const y = this.base - (ca - alt) * px;
      if (y < -80 || y > this.h + 80) continue;
      const x = ((hash(i + 3) * 1.5 - 0.25) * this.w + t / (70 + hash(i) * 90)) % (this.w + 240) - 120;
      const puff = 16 + hash(i * 7) * 14;
      ctx.fillStyle = `rgba(255,255,255,${0.75 + 0.2 * hash(i + 11)})`;
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.arc(x + k * puff * 0.9, y + (k % 2) * 7 - (k === 2 ? 8 : 0), puff + hash(i * 3 + k) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Speed lines: air rushing past low down, stretched star-dust in space. */
  private drawStreaks(ctx: CanvasRenderingContext2D, alt: number, v: number): void {
    const vs = visualSpeed(v);
    const a = Math.min(1, v / 900);
    if (a < 0.05) return;
    const space = Math.min(1, Math.max(0, (alt - 40) / 60));
    ctx.lineWidth = 1.2;
    for (const s of this.streaks) {
      const len = Math.min(150, vs * 0.05 * s.k);
      ctx.strokeStyle = `rgba(${space > 0.5 ? "190,215,255" : "255,255,255"},${a * (0.08 + 0.14 * s.k)})`;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x, s.y - len);
      ctx.stroke();
    }
  }

  private drawSunGlow(ctx: CanvasRenderingContext2D, p: number): void {
    const k = Math.min(1, (p - 8) / 2);
    const g = ctx.createRadialGradient(this.w / 2, -this.h * 0.2, 10, this.w / 2, -this.h * 0.2, this.h * (0.6 + k));
    g.addColorStop(0, `rgba(255,220,120,${0.9 * k})`);
    g.addColorStop(1, "rgba(255,120,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  /** Planets grow as you approach and slide past beside the rocket. */
  private drawPlanets(ctx: CanvasRenderingContext2D, p: number): void {
    const { w, h, base } = this;
    const pxp = h * 0.55;
    DESTINATIONS.forEach((d, i) => {
      if (!d.radius) return;
      const dist = d.p - p;
      if (dist > 2.2 || dist < -1.6) return;
      const y = base - dist * pxp;
      const grow = dist > 0 ? 1 / (1 + dist * 1.4) : 1;
      const r = d.radius * grow;
      if (y < -r * 2 || y > h + r * 2) return;
      const x = d.id === "sun" ? w / 2 : i % 2 ? w * 0.22 : w * 0.78;
      if (d.id === "sun") {
        const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6);
        glow.addColorStop(0, "rgba(255,220,120,0.9)");
        glow.addColorStop(1, "rgba(255,120,0,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, y - r * 2.6, w, r * 5.2);
      }
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.25, d.color);
      g.addColorStop(1, "#0d0d12");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (d.id === "jupiter") {
        ctx.strokeStyle = "rgba(120,60,30,0.35)";
        ctx.lineWidth = Math.max(2, r * 0.06);
        for (const k of [-0.4, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(x - r * 0.95, y + k * r); ctx.lineTo(x + r * 0.95, y + k * r); ctx.stroke(); }
      }
      if (d.id === "saturn") {
        ctx.strokeStyle = "rgba(240,220,170,0.8)";
        ctx.lineWidth = Math.max(2, r * 0.08);
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.8, r * 0.45, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (grow > 0.45) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = `700 14px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(d.name.replace("the ", ""), x, y + r + 20);
      }
    });
  }
}
