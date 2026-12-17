import type { FlightSpec } from "./design";
import { DESTINATIONS, FINAL_P, SPACE_P, SUN_HEAT_P, type Destination } from "./destinations";
import { SOLAR_DECAY, WARP_DV, WARP_FROM_P } from "./parts";

/** Space "drag" so coasting ends; progress per (m/s · s) in space. */
export const SPACE_DECAY = 0.002;
export const SPACE_GAIN = (2 * SPACE_DECAY) / 2200;
const KARMAN_KM = 100;
/** Past the Sun every step gets harder: progress slows by 1 / (1 + (p − 10) / DEEP_SPACE). */
export const TUNING = { deepSpace: 4.5 };
/** Staging within this many real seconds of a tank running dry is "perfect". */
export const PERFECT_WINDOW = 1.2;

export type StageResult = "perfect" | "early" | "late";
export type EndReason = "fell" | "stopped" | "burned" | "edge";

export class Flight {
  t = 0;
  real = 0;
  h = 0;
  v = 0;
  /** Progress past space (starts at SPACE_P). */
  sp = SPACE_P;
  stage = 0;
  fuel: number[];
  boosterFuel: number;
  boostersOn: boolean;
  emptyAt: (number | null)[];
  thrusting = false;
  perfect = 0;
  done = false;
  endReason: EndReason | null = null;
  reached: Destination[] = [];
  maxP = 0;
  dropped: { stage: number; at: number }[] = [];
  /** Real time the warp core fired (null = not yet). */
  warpedAt: number | null = null;

  constructor(public spec: FlightSpec) {
    this.fuel = spec.stages.map((s) => s.fuel);
    this.boosterFuel = spec.boosters?.fuel ?? 0;
    this.boostersOn = !!spec.boosters;
    this.emptyAt = spec.stages.map(() => null);
  }

  get inSpace(): boolean { return this.h >= KARMAN_KM; }
  /** One number for "how far": altitude/50 below space, then the stylised scale. */
  get p(): number { return this.inSpace ? this.sp : this.h / 50; }
  get canStage(): boolean { return !this.done && this.stage < this.spec.stages.length - 1; }
  get stageFuel(): number { return this.fuel[this.stage] / Math.max(0.001, this.spec.stages[this.stage].fuel); }
  /** Simulated seconds of burning left in the current stage. */
  get burnLeft(): number {
    const s = this.spec.stages[this.stage];
    return s.thrust > 0 ? this.fuel[this.stage] / (s.thrust / s.ve) : 0;
  }

  mass(): number {
    let m = this.spec.top;
    for (let i = this.stage; i < this.spec.stages.length; i++) m += this.spec.stages[i].dry + this.fuel[i];
    if (this.boostersOn && this.spec.boosters) m += this.spec.boosters.dry + this.boosterFuel;
    return m;
  }

  /** Drops the current stage and lights the next. */
  stageNow(): StageResult {
    const at = this.emptyAt[this.stage];
    const left = this.stageFuel;
    const result: StageResult = at !== null ? (this.real - at <= PERFECT_WINDOW ? "perfect" : "late") : left < 0.03 ? "perfect" : "early";
    if (result === "perfect") this.perfect++;
    this.dropped.push({ stage: this.stage, at: this.real });
    this.stage++;
    return result;
  }

  /** Advances the simulation by `dt` simulated seconds (`realDt` real seconds). */
  step(dt: number, realDt: number): void {
    if (this.done) return;
    this.real += realDt;
    const sub = this.inSpace ? 0.25 : 0.05;
    for (let left = dt; left > 1e-9 && !this.done; left -= sub) this.tick(Math.min(sub, left));
  }

  private tick(dt: number): void {
    this.t += dt;
    const s = this.spec.stages[this.stage];
    let thrust = 0;
    if (this.fuel[this.stage] > 0 && s.thrust > 0 && (!s.spaceOnly || this.inSpace)) {
      const air = this.inSpace ? 1 : s.vacuum ? 0.5 + 0.5 * Math.min(1, this.h / 40) : 1;
      thrust += s.thrust * air;
      this.fuel[this.stage] = Math.max(0, this.fuel[this.stage] - (s.thrust / s.ve) * dt);
      if (this.fuel[this.stage] === 0) this.emptyAt[this.stage] = this.real;
    }
    const b = this.spec.boosters;
    if (b && this.boostersOn) {
      if (this.boosterFuel > 0) {
        thrust += b.thrust;
        this.boosterFuel = Math.max(0, this.boosterFuel - (b.thrust / b.ve) * dt);
      } else this.boostersOn = false;
    }
    this.thrusting = thrust > 0;
    const m = this.mass();

    if (!this.inSpace) {
      const g = 9.81 * (6371 / (6371 + this.h)) ** 2;
      const rho = 1.225 * Math.exp(-this.h / 8.5);
      const drag = (0.5 * rho * this.v * Math.abs(this.v) * this.spec.dragArea) / (m * 1000);
      this.v += (thrust / m - g - drag) * dt;
      this.h += (this.v * dt) / 1000;
      if (this.h <= 0) {
        this.h = 0;
        if (this.v < 0) this.v = 0;
        if (this.t > 2 && !this.thrusting && !this.canStage) this.end("fell");
        else if (this.t > 2 && this.maxP > 0.01) this.end("fell");
      } else if (this.v < 0 && !this.thrusting && !this.canStage) this.end("fell");
    } else {
      const decay = SPACE_DECAY * (this.spec.solar ? SOLAR_DECAY : 1);
      this.v = Math.max(0, this.v + (thrust / m - decay * this.v) * dt);
      this.sp += (SPACE_GAIN * this.v * dt) / (1 + Math.max(0, this.sp - 10) / TUNING.deepSpace);
      const empty = !this.thrusting && !this.canStage;
      if (this.spec.warp && this.warpedAt === null && empty && this.sp >= WARP_FROM_P) {
        this.v += WARP_DV;
        this.warpedAt = this.real;
      }
      if (this.v < 20 && empty) this.end("stopped");
      if (this.sp >= SUN_HEAT_P && this.sp < SUN_HEAT_P + 0.6 && !this.spec.shield) this.end("burned");
      if (this.sp >= FINAL_P) { this.sp = FINAL_P; this.end("edge"); }
    }
    this.maxP = Math.max(this.maxP, this.p);
    for (const d of DESTINATIONS) if (this.maxP >= d.p && !this.reached.includes(d)) this.reached.push(d);
  }

  private end(reason: EndReason): void {
    this.done = true;
    this.endReason = reason;
  }
}

/** Flies a rocket to the end with perfect staging; used for estimates and tests. */
export function simulate(spec: FlightSpec, maxSeconds = 20000): Flight {
  const f = new Flight(spec);
  while (!f.done && f.t < maxSeconds) {
    if (f.canStage && f.fuel[f.stage] === 0) f.stageNow();
    f.step(f.inSpace && !f.thrusting ? 2 : 0.1, 0.02);
  }
  if (!f.done) f.done = true;
  return f;
}
