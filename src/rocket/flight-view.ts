import { safeInsets } from "../shared/safe";
import { inRect, type Rect } from "../shared/ui";
import type { Design, Levels } from "./design";
import { bareDesign, flightSpec } from "./design";
import { DESTINATIONS, FINAL_P, formatKm, kmAt, nextDestination, type Destination } from "./destinations";
import { drawRocket, layout } from "./draw-rocket";
import { Flight, type StageResult } from "./flight";
import { Backdrop, visualSpeed } from "./flight-backdrop";
import { drawChute, drawVapourCone } from "./flight-fx";

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
interface Smoke { x: number; y: number; r: number; life: number; vy: number; vx: number; }
interface Falling { design: Design; x: number; y: number; vy: number; vx: number; rot: number; spin: number; life: number; chute: boolean; }
interface Note { text: string; sub: string; life: number; color: string; }

export class FlightScene {
  flight: Flight;
  countdown = 3.2;
  fast = false;
  doneFor = 0;
  private back: Backdrop;
  private smoke: Smoke[] = [];
  private falling: Falling[] = [];
  private notes: Note[] = [];
  private seen = new Set<string>();
  private scale: number;
  private base: number;
  private boostersWere: boolean;
  private boom = 0;
  private boomDone = false;
  private solarOpen = 0;
  onStage: (r: StageResult) => void = () => {};
  onReach: (d: Destination, first: boolean) => void = () => {};
  onBoom: () => void = () => {};
  onWarp: () => void = () => {};
  private warpFlash = 0;
  private warpSeen = false;

  constructor(public design: Design, levels: Levels, private visited: string[], private w: number, private h: number) {
    this.flight = new Flight(flightSpec(design, levels));
    this.boostersWere = this.flight.boostersOn;
    this.base = h * 0.64;
    this.scale = this.fitScale(0);
    this.back = new Backdrop(w, h, this.base);
  }

  /** Fits the rocket (from `stage` up) into ~34% of the height and ~45% of the width, never above 1.5×. */
  private fitScale(stage: number): number {
    const lay = layout(this.design, stage);
    let minX = 0;
    let maxX = 0;
    for (const b of lay.blocks) { minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x + b.w); }
    const wide = Math.max(60, maxX - minX);
    return Math.min(1.5, (this.h * 0.34) / (-lay.top + 30), (this.w * 0.45) / wide);
  }

  /** Altitude in km, continuous from the pad into deep space. */
  get alt(): number { return this.flight.inSpace ? kmAt(this.flight.p) : this.flight.h; }

  get stageButton(): Rect | null {
    const f = this.flight;
    if (this.countdown > 0 || !f.canStage || f.stageFuel > 0.25) return null;
    return { x: this.w / 2 - 105, y: this.h - 132 - safeInsets().bottom, w: 210, h: 68 };
  }
  get fastButton(): Rect { return { x: this.w - 70, y: this.h - 126 - safeInsets().bottom, w: 56, h: 56 }; }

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
    const chute = i === 0 && d.parachute;
    this.falling.push({
      design: bareDesign({ stages: [d.stages[i]], fins: i === 0 && d.fins, parachute: chute }),
      x: this.w / 2, y: this.base, vy: 0.5, vx: (Math.random() - 0.5) * 0.8, rot: 0, spin: chute ? 0 : (Math.random() - 0.5) * 0.05, life: 1, chute,
    });
    this.notes.push(r === "perfect" ? { text: "PERFECT STAGE!", sub: "Bonus coins", life: 1, color: "#4ade80" }
      : r === "early" ? { text: "Too early!", sub: "Fuel thrown away", life: 1, color: "#fbbf24" }
      : { text: "A bit late", sub: "Dead weight slowed you", life: 1, color: "#fbbf24" });
    this.onStage(r);
  }

  /** Simulated seconds per real second: quick through boring parts, long burns never drag on. */
  private timeScale(): number {
    const f = this.flight;
    const ts = !f.inSpace ? 8 : f.thrusting ? Math.min(800, Math.max(40, f.burnLeft / 8)) : 150;
    return ts * (this.fast ? 3 : 1);
  }

  update(dt: number): void {
    const f = this.flight;
    if (this.countdown > 0) { this.countdown -= dt; return; }
    if (f.done) this.doneFor += dt;
    f.step(dt * this.timeScale(), dt);
    if (f.spec.autopilot && f.canStage && f.fuel[f.stage] === 0 && !(f.spec.stages[f.stage].spaceOnly && !f.inSpace)) this.doStage();
    if (f.warpedAt !== null && !this.warpSeen) {
      this.warpSeen = true;
      this.warpFlash = 1;
      this.notes.push({ text: "⚡ WARP! ⚡", sub: "Warp core fired", life: 1.4, color: "#c7b8ff" });
      this.onWarp();
    }
    this.warpFlash = Math.max(0, this.warpFlash - dt * 0.8);
    this.back.update(dt * (this.fast ? 1.6 : 1), f.v);

    if (this.boostersWere && !f.boostersOn) {
      this.boostersWere = false;
      this.falling.push({
        design: bareDesign({ stages: [{ engine: null, tanks: [] }], boosters: this.design.boosters }),
        x: this.w / 2, y: this.base, vy: 0.5, vx: 0, rot: 0, spin: 0.01, life: 1, chute: false,
      });
    }
    if (!this.boomDone && !f.inSpace && f.v > 343) { this.boomDone = true; this.boom = 1; this.onBoom(); }
    this.boom = Math.max(0, this.boom - dt * 0.9);
    this.solarOpen = f.inSpace ? Math.min(1, this.solarOpen + dt) : 0;
    // After a stage drops, the smaller rocket eases to a slightly bigger size.
    this.scale += (this.fitScale(f.stage) - this.scale) * Math.min(1, dt * 1.5);

    for (const d of f.reached) {
      if (this.seen.has(d.id)) continue;
      this.seen.add(d.id);
      const first = !this.visited.includes(d.id);
      this.notes.push({ text: `${d.emoji} ${d.id === "sun" ? "You reached the Sun!" : `Reached ${d.name}!`}`, sub: first ? `NEW! +${d.bonus} coins` : "", life: 1.4, color: "#ffd166" });
      this.onReach(d, first);
    }

    const vs = visualSpeed(f.v);
    if (f.thrusting && f.h < 45) {
      for (let i = 0; i < 3; i++) this.smoke.push({ x: this.w / 2 + (Math.random() - 0.5) * 24, y: this.base + 16, r: 7 + Math.random() * 7, life: 1, vy: 1 + vs / 60, vx: (Math.random() - 0.5) * 2 });
    }
    for (const s of this.smoke) { s.y += s.vy; s.x += s.vx; s.r += 0.7; s.life -= 0.014; }
    this.smoke = this.smoke.filter((s) => s.life > 0 && s.y < this.h + 60);
    for (const b of this.falling) {
      b.vy += f.inSpace ? 0.02 : b.chute && b.y > this.base + 60 ? 0.05 + vs / 6000 : 0.12 + vs / 4000;
      b.y += b.vy;
      b.x += b.vx;
      b.rot += b.spin;
      if (f.inSpace) b.life -= dt * 0.25;
    }
    this.falling = this.falling.filter((b) => b.y < this.h + 300 && b.life > 0);
    for (const n of this.notes) n.life -= dt * 0.45;
    this.notes = this.notes.filter((n) => n.life > 0);
  }

  render(ctx: CanvasRenderingContext2D, t: number): void {
    const { w, h } = this;
    const f = this.flight;
    this.back.draw(ctx, this.alt, f.p, this.countdown > 0 ? 0 : f.v, t);

    for (const s of this.smoke) {
      ctx.fillStyle = `rgba(235,235,240,${s.life * 0.55})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of this.falling) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      drawRocket(ctx, b.design, 0, 0, this.scale);
      if (b.chute && !f.inSpace && b.y > this.base + 60) drawChute(ctx, layout(b.design).top * this.scale);
      ctx.restore();
    }

    const air = !f.inSpace && this.countdown <= 0;
    const shake = f.thrusting && air ? (Math.random() - 0.5) * (2 + Math.min(4, f.v / 150)) : 0;
    const x = w / 2 + shake;
    drawRocket(ctx, this.design, x, this.base, this.scale, {
      from: f.stage,
      boosters: f.boostersOn,
      flame: f.thrusting && f.fuel[f.stage] > 0 ? 1 : 0,
      boosterFlame: f.boostersOn && f.boosterFuel > 0 && this.countdown <= 0 ? 1 : 0,
      solarOpen: this.solarOpen,
      t,
    });
    if (this.boom > 0) this.drawBoom(ctx, x);
    if (this.warpFlash > 0) {
      ctx.fillStyle = `rgba(220,210,255,${this.warpFlash * 0.7})`;
      ctx.fillRect(0, 0, w, h);
    }
    this.drawHud(ctx, t);
  }

  /** Vapour cone when breaking the sound barrier. */
  private drawBoom(ctx: CanvasRenderingContext2D, x: number): void {
    drawVapourCone(ctx, x, this.base + layout(this.design, this.flight.stage).top * this.scale, this.boom);
  }

  private drawHud(ctx: CanvasRenderingContext2D, t: number): void {
    const { w } = this;
    const ins = safeInsets();
    const T = ins.top;
    const h = this.h - ins.bottom;
    const f = this.flight;
    const txt = (s: string, x: number, y: number, font: string, color = "#fff", align: CanvasTextAlign = "left") => {
      ctx.font = font;
      ctx.textAlign = align;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.strokeText(s, x, y);
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    };
    if (this.countdown > 0) {
      const n = Math.ceil(this.countdown - 0.2);
      txt(n > 0 ? String(n) : "LIFTOFF!", w / 2, h * 0.33, `900 ${n > 0 ? 84 : 50}px ${FONT}`, "#fff", "center");
    }
    txt(formatKm(kmAt(f.p)), 16, 46 + T, `900 30px ${FONT}`);
    const speed = !f.inSpace && f.v > 60 ? `${Math.round(f.v)} m/s · Mach ${(f.v / 343).toFixed(1)}` : `${Math.round(f.v)} m/s`;
    txt(speed, 16, 70 + T, `700 14px ${FONT}`, "rgba(255,255,255,0.9)");
    const next = nextDestination(f.maxP);
    if (next) txt(`Next: ${next.emoji} ${next.name}`, 16, 92 + T, `700 14px ${FONT}`, "#ffd166");
    if (this.fast) txt("⏩ ×3", 16, 114 + T, `800 13px ${FONT}`, "#9ad1ff");

    // route bar
    const x = w - 18;
    const top = 70 + T;
    const bottom = h - 175;
    const yOf = (p: number) => bottom - (Math.min(p, FINAL_P) / FINAL_P) * (bottom - top);
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
    ctx.strokeStyle = "#ff8a4c";
    ctx.beginPath();
    ctx.moveTo(x, bottom);
    ctx.lineTo(x, yOf(f.p));
    ctx.stroke();
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = "right";
    for (const d of DESTINATIONS) if (d.p >= 1) ctx.fillText(d.emoji, x - 8, yOf(d.p) + 5);
    ctx.fillStyle = "#ff6b35";
    ctx.beginPath();
    ctx.arc(x, yOf(f.p), 6, 0, Math.PI * 2);
    ctx.fill();

    if (this.countdown <= 0) {
      const fy = h - 40;
      txt(`Stage ${f.stage + 1}/${f.spec.stages.length}`, 16, fy - 12, `700 13px ${FONT}`);
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(16, fy, 120, 10);
      const fuel = f.stageFuel;
      ctx.fillStyle = fuel > 0.25 ? "#4ade80" : fuel > 0 ? "#fbbf24" : "#f87171";
      ctx.fillRect(16, fy, 120 * fuel, 10);
      const s = f.spec.stages[f.stage];
      if (s.spaceOnly && !f.inSpace && fuel > 0) txt("Ion drive waits for space…", 16, fy - 32, `700 13px ${FONT}`, "#9ad1ff");
      else if (fuel === 0 && !f.canStage && !f.done) txt("Coasting…", 16, fy - 32, `700 13px ${FONT}`, "#9ad1ff");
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
      const y = h * 0.2 + i * 62;
      txt(n.text, w / 2, y, `900 26px ${FONT}`, n.color, "center");
      if (n.sub) txt(n.sub, w / 2, y + 24, `700 15px ${FONT}`, "#fff", "center");
    });
    ctx.globalAlpha = 1;
  }
}
