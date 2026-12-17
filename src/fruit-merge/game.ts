import Matter from "matter-js";
import { FRUITS, mergedTier, randomDropTier } from "./fruits";
import { BOX, DANGER_Y, DROP_Y } from "./layout";
import { DangerTimer, Score } from "./rules";
import { Effects, localGet, localSet } from "./fx";
import { Bins } from "./bins";

const { Engine, Bodies, Body, Composite, Events } = Matter;

export interface FruitBody extends Matter.Body {
  tier: number;
  droppedAt: number;
}

const DROP_COOLDOWN_MS = 450;
const WALL = 60;

export class Game {
  engine = Engine.create({ gravity: { x: 0, y: 1.6 } });
  fruits = new Set<FruitBody>();
  fx = new Effects();
  score = new Score();
  danger = new DangerTimer();
  bins = new Bins();
  /** True while the bin is picked and the next tap throws a fruit away. */
  binning = false;
  /** Time a bin was last earned, for the button flash. */
  binEarnedAt = -Infinity;
  warning = 0;
  best = Number(localGet("best") ?? 0);
  newBest = false;
  over = false;
  aimX = (BOX.left + BOX.right) / 2;
  current = 0;
  next = 0;
  private lastDrop = -Infinity;
  private pending: [FruitBody, FruitBody][] = [];
  now = 0;

  constructor() {
    const t = WALL / 2;
    const midY = (BOX.top + BOX.bottom) / 2 - 200;
    const h = BOX.bottom - BOX.top + 600;
    Composite.add(this.engine.world, [
      Bodies.rectangle((BOX.left + BOX.right) / 2, BOX.bottom + t, BOX.right - BOX.left + WALL * 2, WALL, { isStatic: true }),
      Bodies.rectangle(BOX.left - t, midY, WALL, h, { isStatic: true }),
      Bodies.rectangle(BOX.right + t, midY, WALL, h, { isStatic: true }),
    ]);
    Events.on(this.engine, "collisionStart", (e) => this.onContacts(e.pairs));
    Events.on(this.engine, "collisionActive", (e) => this.onContacts(e.pairs));
    this.restart();
  }

  restart(): void {
    for (const f of this.fruits) Composite.remove(this.engine.world, f);
    this.fruits.clear();
    this.score = new Score();
    this.bins = new Bins();
    this.binning = false;
    this.danger.reset();
    this.warning = 0;
    this.over = false;
    this.newBest = false;
    this.current = randomDropTier();
    this.next = randomDropTier();
  }

  get canDrop(): boolean {
    return !this.over && this.now - this.lastDrop >= DROP_COOLDOWN_MS;
  }

  /** Keeps the aim inside the box for the current fruit's size. */
  aim(x: number): void {
    const r = FRUITS[this.current].radius;
    this.aimX = Math.max(BOX.left + r + 1, Math.min(BOX.right - r - 1, x));
  }

  drop(): void {
    if (!this.canDrop) return;
    this.aim(this.aimX);
    const f = this.spawn(this.current, this.aimX, DROP_Y);
    Body.setVelocity(f, { x: 0, y: 2 });
    this.lastDrop = this.now;
    this.current = this.next;
    this.next = randomDropTier();
    this.aim(this.aimX);
    this.fx.vibrate(8);
  }

  /** The fruit under a tap (a little forgiving), or null. */
  fruitAt(x: number, y: number): FruitBody | null {
    let best: FruitBody | null = null;
    let bestD = Infinity;
    for (const f of this.fruits) {
      const d = Math.hypot(f.position.x - x, f.position.y - y) - FRUITS[f.tier].radius;
      if (d < 10 && d < bestD) {
        best = f;
        bestD = d;
      }
    }
    return best;
  }

  /** Picks or puts back the bin. */
  toggleBin(): void {
    if (this.over) return;
    if (this.bins.count === 0) this.fx.popup(166, 100, `Bin at ${this.bins.nextAt}`);
    this.binning = !this.binning && this.bins.count > 0;
  }

  /** Throws away the fruit under the tap; any tap ends bin mode. */
  binAt(x: number, y: number): boolean {
    this.binning = false;
    const f = this.fruitAt(x, y);
    if (!f || !this.bins.use()) return false;
    this.fruits.delete(f);
    Composite.remove(this.engine.world, f);
    this.fx.burst(f.position.x, f.position.y, f.tier + 1);
    this.fx.popup(f.position.x, f.position.y, "🗑️ Gone!");
    this.fx.pop(f.tier);
    this.fx.vibrate(30);
    return true;
  }

  private spawn(tier: number, x: number, y: number): FruitBody {
    const f = FRUITS[tier];
    const body = Bodies.circle(x, y, f.radius, {
      restitution: 0.25,
      friction: 0.08,
      frictionStatic: 0.4,
      frictionAir: 0.008,
      density: 0.001 + tier * 0.0002,
    }) as FruitBody;
    body.tier = tier;
    body.droppedAt = this.now;
    this.fruits.add(body);
    Composite.add(this.engine.world, body);
    return body;
  }

  private onContacts(pairs: Matter.Pair[]): void {
    for (const p of pairs) {
      const a = p.bodyA as FruitBody;
      const b = p.bodyB as FruitBody;
      if (a.tier === undefined || a.tier !== b.tier) continue;
      if (!this.fruits.has(a) || !this.fruits.has(b)) continue;
      this.pending.push([a, b]);
    }
  }

  private resolveMerges(): void {
    const used = new Set<FruitBody>();
    for (const [a, b] of this.pending) {
      if (used.has(a) || used.has(b) || !this.fruits.has(a) || !this.fruits.has(b)) continue;
      used.add(a).add(b);
      this.fruits.delete(a);
      this.fruits.delete(b);
      Composite.remove(this.engine.world, [a, b]);
      const x = (a.position.x + b.position.x) / 2;
      const y = (a.position.y + b.position.y) / 2;
      const earned = this.score.merge(a.tier, this.now);
      const nt = mergedTier(a.tier);
      if (nt !== null) {
        const r = FRUITS[nt].radius;
        const nx = Math.max(BOX.left + r, Math.min(BOX.right - r, x));
        const merged = this.spawn(nt, nx, Math.min(y, BOX.bottom - r));
        merged.droppedAt = -Infinity;
        Body.setVelocity(merged, { x: (a.velocity.x + b.velocity.x) / 2, y: -2 });
      }
      this.fx.burst(x, y, a.tier + 1);
      this.fx.popup(x, y, this.score.combo > 1 ? `+${earned} x${Math.min(this.score.combo, 5)}` : `+${earned}`);
      this.fx.pop(a.tier);
      this.fx.vibrate(15 + a.tier * 4);
    }
    this.pending = [];
  }

  /** Advances one fixed physics step. */
  step(dtMs: number): void {
    this.now += dtMs;
    this.fx.step();
    if (this.over) return;
    Engine.update(this.engine, dtMs);
    this.resolveMerges();
    if (this.bins.update(this.score.value) > 0) {
      this.binEarnedAt = this.now;
      this.fx.popup(200, BOX.top + 70, "+1 🗑️ Bin earned!");
    }

    let overLine = false;
    for (const f of this.fruits) {
      if (this.now - f.droppedAt < 1200) continue;
      if (f.position.y - FRUITS[f.tier].radius < DANGER_Y && Math.abs(f.velocity.y) < 1.5) overLine = true;
    }
    this.warning = this.danger.update(overLine, this.now);
    if (this.warning >= 1) this.endGame();
  }

  private endGame(): void {
    this.over = true;
    this.binning = false;
    if (this.score.value > this.best) {
      this.best = this.score.value;
      this.newBest = true;
      localSet("best", String(this.best));
    }
    this.fx.vibrate(200);
  }
}
