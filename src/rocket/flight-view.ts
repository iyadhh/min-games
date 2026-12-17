import type { Design, Levels } from "./design";
import { flightSpec } from "./design";
import { DESTINATIONS, FINAL_P, formatKm, kmAt, nextDestination, type Destination } from "./destinations";
import { drawRocket, layout } from "./draw-rocket";
import { Flight, type StageResult } from "./flight";
import { inRect, type Rect } from "../shared/ui";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const PX_PER_KM = 70;
interface Smoke { x: number; y: number; r: number; life: number; vy: number; vx: number; }
interface Falling { design: Design; x: number; y: number; vy: number; rot: number; spin: number; }
interface Note { text: string; sub: string; life: number; color: string; }

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

function skyColor(h: number): string {
  const stops: [number, number[]][] = [[0, [135, 206, 250]], [15, [61, 123, 217]], [40, [27, 45, 107]], [70, [9, 13, 36]], [100, [2, 3, 10]]];
  for (let i = 1; i < stops.length; i++) {
    if (h <= stops[i][0]) {
      const [h0, a] = stops[i - 1];
      const [h1, b] = stops[i];
      const t = (h - h0) / (h1 - h0);
      return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(",")})`;
    }
  }
  return "rgb(2,3,10)";
}

export class FlightScene {
  flight: Flight;
  countdown = 3.2;
  fast = false;
  doneFor = 0;
  private smoke: Smoke[] = [];
  private falling: Falling[] = [];
  private notes: Note[] = [];
  private seen = new Set<string>();
  private starShift = 0;
  private scale: number;
  private boostersWere = false;
  onStage: (r: StageResult) => void = () => {};
  onReach: (d: Destination, first: boolean) => void = () => {};

  constructor(public design: Design, levels: Levels, private visited: string[], private w: number, private h: number) {
    this.flight = new Flight(flightSpec(design, levels));
    this.boostersWere = this.flight.boostersOn;
    this.scale = Math.min(2.2, (h * 0.38) / (-layout(design).top + 20));
  }

  get stageButton(): Rect | null {
    const f = this.flight;
    if (this.countdown > 0 || !f.canStage || f.stageFuel > 0.25) return null;
    return { x: this.w / 2 - 105, y: this.h - 130, w: 210, h: 68 };
  }
  get fastButton(): Rect { return { x: this.w - 70, y: this.h - 124, w: 56, h: 56 }; }

  tap(x: number, y: number): void {
    const sb = this.stageButton;
    if (sb && inRect(sb, x, y)) this.doStage();
    else if (inRect(this.fastButton, x, y)) this.fast = !this.fast;
  }

  private doStage(): void {
    const f = this.flight;
    const i = f.stage;
    const r = f.stageNow();
    const d = this.design;
    this.falling.push({ design: { stages: [d.stages[i]], nose: false, fins: i === 0 && d.fins, boosters: false, shield: false }, x: this.w / 2, y: this.h * 0.68, vy: 1, rot: 0, spin: (Math.random() - 0.5) * 0.06 });
    this.notes.push(r === "perfect" ? { text: "PERFECT STAGE!", sub: "Bonus coins", life: 1, color: "#4ade80" } : r === "early" ? { text: "Too early!", sub: "Fuel thrown away", life: 1, color: "#fbbf24" } : { text: "A bit late", sub: "Dead weight slowed you", life: 1, color: "#fbbf24" });
    this.onStage(r);
  }

  update(realDt: number): void {
    const f = this.flight;
    if (this.countdown > 0) {
      this.countdown -= realDt;
      return;
    }
    if (f.done) { this.doneFor += realDt; }
    const ts = !f.inSpace ? 8 : f.thrusting ? 40 : 150;
    f.step(realDt * ts * (this.fast ? 3 : 1), realDt);
    if (this.boostersWere && !f.boostersOn) {
      this.boostersWere = false;
      this.falling.push({ design: { stages: [{ engine: null, tanks: [] }], nose: false, fins: false, boosters: true, shield: false }, x: this.w / 2, y: this.h * 0.68, vy: 1, rot: 0, spin: 0.02 });
    }
    for (const d of f.reached) {
      if (this.seen.has(d.id)) continue;
      this.seen.add(d.id);
      const first = !this.visited.includes(d.id);
      this.notes.push({ text: `${d.emoji} ${d.id === "sun" ? "You reached the Sun!" : `Reached ${d.name}!`}`, sub: first ? `NEW! +${d.bonus} coins` : "", life: 1.4, color: "#ffd166" });
      this.onReach(d, first);
    }
    const base = this.h * 0.68;
    if (f.thrusting && f.h < 50) {
      for (let i = 0; i < 2; i++) this.smoke.push({ x: this.w / 2 + (Math.random() - 0.5) * 20, y: base + 10, r: 6 + Math.random() * 6, life: 1, vy: 2 + Math.min(10, f.v / 80), vx: (Math.random() - 0.5) * 1.5 });
    }
    for (const s of this.smoke) { s.y += s.vy; s.x += s.vx; s.r += 0.6; s.life -= 0.012; }
    this.smoke = this.smoke.filter((s) => s.life > 0 && s.y < this.h + 50);
    for (const b of this.falling) { b.vy += f.inSpace ? 0.03 : 0.25; b.y += b.vy; b.rot += b.spin; }
    this.falling = this.falling.filter((b) => b.y < this.h + 300);
    for (const n of this.notes) n.life -= realDt * 0.45;
    this.notes = this.notes.filter((n) => n.life > 0);
    this.starShift += f.inSpace ? Math.min(30, f.v / 150) : 0;
  }

  render(ctx: CanvasRenderingContext2D, t: number): void {
    const { w, h } = this;
    const f = this.flight;
    const base = h * 0.68;
    const alt = f.h;
    ctx.fillStyle = skyColor(alt);
    ctx.fillRect(0, 0, w, h);

    // stars
    const starAlpha = Math.max(0, Math.min(1, (alt - 25) / 50));
    if (starAlpha > 0) {
      ctx.fillStyle = `rgba(255,255,255,${starAlpha})`;
      for (let i = 0; i < 120; i++) {
        const x = hash(i) * w;
        const y = (hash(i + 500) * h + this.starShift * (0.3 + hash(i + 900))) % h;
        const s = hash(i + 77) < 0.1 ? 2.2 : 1.2;
        ctx.fillRect(x, y, s, s);
      }
    }

    if (!f.inSpace) this.drawLowSky(ctx, alt, base, t);
    else this.drawSpace(ctx, f.p, base);

    for (const s of this.smoke) {
      ctx.fillStyle = `rgba(235,235,240,${s.life * 0.5})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of this.falling) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      drawRocket(ctx, b.design, 0, 0, this.scale);
      ctx.restore();
    }

    const shake = f.thrusting && !f.inSpace && this.countdown <= 0 ? (Math.random() - 0.5) * 2.5 : 0;
    drawRocket(ctx, this.design, w / 2 + shake, base, this.scale, {
      from: f.stage,
      boosters: f.boostersOn,
      flame: f.thrusting && f.fuel[f.stage] > 0 ? 1 : 0,
      boosterFlame: f.boostersOn && f.boosterFuel > 0 && this.countdown <= 0 ? 1 : 0,
      t,
    });
    this.drawHud(ctx, t);
  }

  private drawLowSky(ctx: CanvasRenderingContext2D, alt: number, base: number, t: number): void {
    const { w, h } = this;
    const groundY = base + alt * PX_PER_KM;
    if (groundY < h + 10) {
      ctx.fillStyle = "#3d8b4a";
      ctx.fillRect(0, groundY, w, h);
      ctx.fillStyle = "#2f6e3a";
      for (let i = 0; i < 8; i++) ctx.fillRect(i * w / 8 + 10, groundY - 14 - hash(i) * 20, 18, 30);
      ctx.fillStyle = "#555b6e";
      ctx.fillRect(w / 2 - 60, groundY - 6, 120, 10);
      ctx.fillStyle = "#6c7389";
      ctx.fillRect(w / 2 + 34, groundY - 120, 8, 116);
    }
    for (let i = 0; i < 40; i++) {
      const ca = 1.5 + i * 0.4;
      const y = base + (alt - ca) * PX_PER_KM;
      if (y < -60 || y > h + 60) continue;
      const x = ((hash(i + 3) * 1.4 - 0.2) * w + t / (60 + hash(i) * 80)) % (w + 200) - 100;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(x + k * 22, y + (k % 2) * 6, 18 + hash(i * 7 + k) * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawSpace(ctx: CanvasRenderingContext2D, p: number, base: number): void {
    const { w, h } = this;
    const pxp = h * 0.55;
    if (p < 3.2) {
      const y = base + 140 + (p - 2) * pxp * 0.8;
      const g = ctx.createRadialGradient(w / 2, y + w * 1.6, w * 1.5, w / 2, y + w * 1.6, w * 1.72);
      g.addColorStop(0, "#2b6cb0");
      g.addColorStop(0.92, "#5aa9e6");
      g.addColorStop(1, "rgba(120,190,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(w / 2, y + w * 1.6, w * 1.72, 0, Math.PI * 2);
      ctx.fill();
    }
    DESTINATIONS.forEach((d, i) => {
      if (!d.radius) return;
      const y = base - (d.p - p) * pxp;
      const r = d.radius;
      if (y < -r * 2 || y > h + r * 2) return;
      const x = d.id === "sun" ? w / 2 : i % 2 ? w * 0.2 : w * 0.8;
      if (d.id === "sun") {
        const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.5);
        glow.addColorStop(0, "rgba(255,220,120,0.9)");
        glow.addColorStop(1, "rgba(255,120,0,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, y - r * 2.5, w, r * 5);
      }
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.25, d.color);
      g.addColorStop(1, "#111");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (d.id === "jupiter") {
        ctx.strokeStyle = "rgba(120,60,30,0.35)";
        ctx.lineWidth = 6;
        for (const k of [-0.4, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(x - r * 0.95, y + k * r); ctx.lineTo(x + r * 0.95, y + k * r); ctx.stroke(); }
      }
      if (d.id === "saturn") {
        ctx.strokeStyle = "rgba(240,220,170,0.8)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.8, r * 0.45, -0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = `700 14px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(d.name.replace("the ", ""), x, y + r + 20);
    });
  }

  private drawHud(ctx: CanvasRenderingContext2D, t: number): void {
    const { w, h } = this;
    const f = this.flight;
    const txt = (s: string, x: number, y: number, font: string, color = "#fff", align: CanvasTextAlign = "left") => {
      ctx.font = font;
      ctx.textAlign = align;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.4)";
      ctx.strokeText(s, x, y);
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    };
    if (this.countdown > 0) {
      const n = Math.ceil(this.countdown - 0.2);
      txt(n > 0 ? String(n) : "LIFTOFF!", w / 2, h * 0.35, `900 ${n > 0 ? 80 : 48}px ${FONT}`, "#fff", "center");
    }
    txt(formatKm(kmAt(f.p)), 16, 46, `900 30px ${FONT}`);
    txt(`${Math.round(f.v)} m/s`, 16, 70, `600 14px ${FONT}`, "rgba(255,255,255,0.85)");
    const next = nextDestination(f.maxP);
    if (next) txt(`Next: ${next.emoji} ${next.name}`, 16, 92, `700 14px ${FONT}`, "#ffd166");

    // route bar with every destination
    const x = w - 18;
    const top = 70;
    const bottom = h - 170;
    const yOf = (p: number) => bottom - (Math.min(p, FINAL_P) / FINAL_P) * (bottom - top);
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = "right";
    for (const d of DESTINATIONS) {
      if (d.p < 1) continue;
      ctx.fillText(d.emoji, x - 8, yOf(d.p) + 5);
    }
    ctx.fillStyle = "#ff6b35";
    ctx.beginPath();
    ctx.arc(x, yOf(f.p), 6, 0, Math.PI * 2);
    ctx.fill();

    // stage fuel
    if (this.countdown <= 0) {
      const fy = h - 40;
      txt(`Stage ${f.stage + 1}/${f.spec.stages.length}`, 16, fy - 12, `700 13px ${FONT}`);
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(16, fy, 120, 10);
      const fuel = f.stageFuel;
      ctx.fillStyle = fuel > 0.25 ? "#4ade80" : fuel > 0 ? "#fbbf24" : "#f87171";
      ctx.fillRect(16, fy, 120 * fuel, 10);
      if (fuel === 0 && !f.canStage && !f.done) txt("Coasting…", 16, fy - 32, `700 13px ${FONT}`, "#9ad1ff");
    }

    const sb = this.stageButton;
    if (sb) {
      const empty = f.stageFuel === 0;
      const pulse = empty ? 1 + 0.06 * Math.sin(t / 90) : 1;
      ctx.save();
      ctx.translate(sb.x + sb.w / 2, sb.y + sb.h / 2);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = empty ? "#ff6b35" : "rgba(255,107,53,0.6)";
      ctx.beginPath();
      ctx.roundRect(-sb.w / 2, -sb.h / 2, sb.w, sb.h, 34);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = `900 24px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(`STAGE ${f.stage + 2} ▶`, 0, 9);
      ctx.restore();
    }
    const fb = this.fastButton;
    ctx.fillStyle = this.fast ? "#ffd166" : "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(fb.x + fb.w / 2, fb.y + fb.h / 2, fb.w / 2, 0, Math.PI * 2);
    ctx.fill();
    txt("⏩", fb.x + fb.w / 2, fb.y + fb.h / 2 + 8, `22px ${FONT}`, "#fff", "center");

    this.notes.forEach((n, i) => {
      ctx.globalAlpha = Math.min(1, n.life * 2);
      const y = h * 0.22 + i * 64;
      txt(n.text, w / 2, y, `900 26px ${FONT}`, n.color, "center");
      if (n.sub) txt(n.sub, w / 2, y + 24, `700 15px ${FONT}`, "#fff", "center");
    });
    ctx.globalAlpha = 1;
  }
}
