import { act } from "./ai";
import { Creature, PLAYER } from "./creature";
import { POWER_NAME, Powers, type Krill, type PowerKind, type PowerUp } from "./items";
import { MISSION_BONUS, newMissions, updateMissions, type Mission, type Stats } from "./missions";
import { OCEAN, ZONE_MULT, depthMeters, zoneAt } from "./ocean";
import { biteScore, canEat, Combo, EVOLUTIONS, evolutionIndex, grownSize, isDeadly, START_SIZE } from "./rules";
import { topUp, type View } from "./spawner";

export interface Popup { x: number; y: number; text: string; life: number; color: string; }
export interface Bubble { x: number; y: number; r: number; life: number; }
export interface Banner { text: string; sub: string; life: number; }

const an = (name: string) => (/^[AEIOU]/.test(name) ? `an ${name}` : `a ${name}`);

const BASE_SPEED = 3.4;
const DASH_TICKS = 24;
const DASH_COOLDOWN = 150;

export interface WorldEvents {
  bite(combo: number, big: boolean): void;
  levelUp(): void;
  mission(): void;
  power(kind: PowerKind): void;
  hurt(): void;
  die(): void;
}

export class World {
  player = new Creature("player", PLAYER, START_SIZE, OCEAN.w / 2, 500);
  fish: Creature[] = [];
  krill: Krill[] = [];
  powerUps: PowerUp[] = [];
  powers = new Powers();
  combo = new Combo();
  missions: Mission[] = newMissions();
  stats: Stats = { fishEaten: 0, maxDepth: 0, golden: 0, evolution: 0, maxCombo: 0, powerUps: 0 };
  popups: Popup[] = [];
  bubbles: Bubble[] = [];
  /** Fish being swallowed: they shrink into the shark's mouth. */
  gulps: Creature[] = [];
  banner: Banner | null = null;
  score = 0;
  tick = 0;
  time = 0;
  alive = true;
  deathReason = "";
  invuln = 0;
  slow = 0;
  dash = 0;
  dashCd = 0;
  shake = 0;
  /** Half the screen diagonal in world units; set by the renderer. */
  view: View = { w: 230, h: 480 };

  constructor(public demo: boolean, public events: Partial<WorldEvents> = {}) {
    this.player.heading = 0;
    this.invuln = 180;
    for (let i = 0; i < 300; i++) topUp(this, this.player, this.view, i * 10, true);
    // A calm start: no hunters close to where you begin, and nothing right on top of you.
    for (const f of this.fish) if (f.kind === "predator" && Math.hypot(f.x - this.player.x, f.y - this.player.y) < 700) f.kind = "fish";
    this.fish = this.fish.filter((f) => Math.hypot(f.x - this.player.x, f.y - this.player.y) > 90);
  }

  get evolution(): number { return evolutionIndex(this.player.size); }
  get frenzy(): boolean { return this.powers.has("frenzy"); }
  get dashCharge(): number { return 1 - this.dashCd / DASH_COOLDOWN; }

  /** `push` is how hard the joystick is pushed (0..1): a gentle push swims slowly. */
  step(target: number | null, wantDash: boolean, push = 1): void {
    this.tick++;
    this.time += 1000 / 60;
    this.powers.step();
    for (const t of ["invuln", "slow", "dash", "dashCd"] as const) if (this[t] > 0) this[t]--;
    this.shake *= 0.85;
    this.movePlayer(target, wantDash, push);
    // Nothing hunts you in the first 3 seconds.
    const chase = this.alive && !this.demo && this.tick > 180 ? this.player : null;
    for (const f of this.fish) {
      act(f, chase, this.frenzy);
      f.move();
      if (f.y < 15) f.vy += 0.4;
    }
    this.moveKrill();
    if (this.alive && !this.demo) this.collide();
    topUp(this, this.player, this.view, this.tick);
    this.stepEffects();
  }

  private movePlayer(target: number | null, wantDash: boolean, push: number): void {
    const p = this.player;
    if (!this.alive) return;
    if (this.demo) target = Math.atan2(Math.sin(this.tick / 140) * 0.6, Math.cos(this.tick / 400));
    if (p.y < 0) {
      p.vy += 0.32; // flying out of the water
      p.vx *= 0.995;
    } else {
      if (wantDash && this.dashCd === 0) {
        this.dash = DASH_TICKS;
        this.dashCd = DASH_COOLDOWN;
        for (let i = 0; i < 8; i++) this.addBubble(p.x, p.y, 2 + Math.random() * 4);
      }
      const speed = BASE_SPEED * (1 + this.evolution * 0.06) * (this.powers.has("speed") ? 1.4 : 1) * (this.slow > 0 ? 0.6 : 1) * (this.dash > 0 ? 2.2 : 1) * (this.dash > 0 ? 1 : 0.35 + 0.65 * push);
      p.steer(target ?? p.heading, target === null ? speed * 0.4 : speed, this.dash > 0 ? 0.25 : 0.1);
    }
    const wasUnder = p.y >= 0;
    p.move();
    if (wasUnder !== p.y >= 0) for (let i = 0; i < 10; i++) this.addBubble(p.x + (Math.random() - 0.5) * p.size * 2, 4, 2 + Math.random() * 5);
    if (p.y > OCEAN.h - p.size * 0.5) { p.y = OCEAN.h - p.size * 0.5; p.vy = -Math.abs(p.vy) * 0.3; }
    this.stats.maxDepth = Math.max(this.stats.maxDepth, depthMeters(p.y));
  }

  private moveKrill(): void {
    const p = this.player;
    const magnet = this.powers.has("magnet") && this.alive;
    for (const k of this.krill) {
      k.vx += (Math.random() - 0.5) * 0.1;
      k.vy += (Math.random() - 0.5) * 0.1;
      k.vx *= 0.96;
      k.vy *= 0.96;
      if (magnet) {
        const dx = p.mouthX() - k.x;
        const dy = p.mouthY() - k.y;
        const d = Math.hypot(dx, dy);
        if (d < 340) { k.x += (dx / d) * 5; k.y += (dy / d) * 5; }
      }
      k.x += k.vx;
      k.y = Math.max(10, k.y + k.vy);
    }
    if (!magnet) return;
    for (const f of this.fish) {
      if (f.kind === "jelly" || f.size > p.size * 0.6) continue;
      const dx = p.x - f.x;
      const dy = p.y - f.y;
      const d = Math.hypot(dx, dy);
      if (d < 300) { f.x += (dx / d) * 2.2; f.y += (dy / d) * 2.2; }
    }
  }

  private collide(): void {
    const p = this.player;
    const mx = p.mouthX();
    const my = p.mouthY();
    const hx = p.x + Math.cos(p.heading) * p.size * 0.9;
    const hy = p.y + Math.sin(p.heading) * p.size * 0.9;
    for (const f of this.fish) {
      if (!f.alive) continue;
      if (f.kind === "jelly") {
        if (Math.hypot(f.x - p.x, f.y - p.y) < f.size * 0.8 + p.size * 0.6) this.sting();
        continue;
      }
      if (canEat(p.size, f.size, this.frenzy)) {
        // Forgiving bite: a wide zone around the head, and fish just ahead get pulled in.
        const dx = f.x - p.x;
        const dy = f.y - p.y;
        const d = Math.hypot(dx, dy);
        const ahead = Math.cos(Math.atan2(dy, dx) - p.heading);
        if (Math.hypot(f.x - hx, f.y - hy) < p.size * 0.95 + f.size * 0.7) { this.eat(f); continue; }
        if (ahead > 0.55 && d < p.size * 2.6 + 30) {
          const pull = 1.4 + Math.hypot(p.vx, p.vy) * 0.3;
          f.x += ((mx - f.x) / d) * pull;
          f.y += ((my - f.y) / d) * pull;
          p.mouth = Math.max(p.mouth, 8);
        }
        continue;
      }
      if (Math.hypot(f.x - mx, f.y - my) < f.size * 0.6 + p.size * 0.25) {
        if (isDeadly(p.size, f.size, this.frenzy)) this.hurt(`You bit ${an(f.species.name)} bigger than you!`, f);
        else this.bump(f);
        if (!this.alive) return;
        continue;
      }
      if (canEat(f.size, p.size) && !this.frenzy && Math.hypot(f.mouthX() - p.x, f.mouthY() - p.y) < p.size * 0.8 + f.size * 0.25) {
        this.hurt(`Eaten by ${an(f.species.name)}!`, f);
        if (!this.alive) return;
      }
    }
    for (let i = this.krill.length - 1; i >= 0; i--) {
      const k = this.krill[i];
      if (Math.hypot(k.x - hx, k.y - hy) < p.size * 1.1 + 10) {
        this.krill.splice(i, 1);
        p.size = grownSize(p.size, 3);
        this.score += Math.round(2 * ZONE_MULT[zoneAt(p.y)]);
        p.mouth = 6;
      }
    }
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const u = this.powerUps[i];
      if (Math.hypot(u.x - p.x, u.y - p.y) < p.size + 22) {
        this.powerUps.splice(i, 1);
        this.powers.give(u.kind);
        this.stats.powerUps++;
        this.banner = { text: POWER_NAME[u.kind], sub: u.kind === "frenzy" ? "Eat anything up to 1.5x your size!" : "", life: 1 };
        this.events.power?.(u.kind);
      }
    }
    this.checkMissions();
  }

  private eat(f: Creature): void {
    const p = this.player;
    const before = this.evolution;
    f.alive = false;
    this.gulps.push(f);
    const mult = this.combo.hit(this.time);
    this.stats.maxCombo = Math.max(this.stats.maxCombo, mult);
    this.stats.fishEaten++;
    const golden = f.kind === "golden";
    if (golden) this.stats.golden++;
    const pts = biteScore(f.size, ZONE_MULT[zoneAt(f.y)], mult) + (golden ? 300 : 0);
    this.score += pts;
    p.size = grownSize(p.size, golden ? f.size * 2.5 : f.size);
    p.mouth = 12;
    const big = f.size > p.size * 0.6;
    this.shake = Math.min(10, (f.size / p.size) * 8);
    this.popups.push({ x: f.x, y: f.y, text: mult > 1 ? `+${pts} x${mult}` : `+${pts}`, life: 1, color: golden ? "#ffd700" : "#ffffff" });
    for (let i = 0; i < 6; i++) this.addBubble(f.x, f.y, 2 + Math.random() * 4);
    this.events.bite?.(mult, big);
    if (this.evolution > before) {
      this.banner = { text: "LEVEL UP!", sub: `You are now a ${EVOLUTIONS[this.evolution].name}`, life: 1.4 };
      this.stats.evolution = this.evolution;
      this.events.levelUp?.();
    }
  }

  private bump(f: Creature): void {
    const p = this.player;
    const a = Math.atan2(f.y - p.y, f.x - p.x);
    f.vx += Math.cos(a) * 2;
    f.vy += Math.sin(a) * 2;
    p.vx -= Math.cos(a) * 1.5;
    p.vy -= Math.sin(a) * 1.5;
  }

  private hurt(reason: string, by: Creature): void {
    if (this.invuln > 0) return;
    const p = this.player;
    if (this.powers.shield) {
      this.powers.shield = false;
      this.invuln = 90;
      this.bump(by);
      p.vx *= 3;
      p.vy *= 3;
      this.banner = { text: "Shield saved you!", sub: "", life: 1 };
      this.events.hurt?.();
      return;
    }
    this.alive = false;
    this.deathReason = reason;
    by.mouth = 15;
    this.events.die?.();
  }

  private sting(): void {
    if (this.invuln > 0) return;
    this.invuln = 60;
    if (this.powers.shield) { this.powers.shield = false; return; }
    const p = this.player;
    p.size = Math.max(START_SIZE * 0.8, p.size * 0.92);
    this.slow = 60;
    this.popups.push({ x: p.x, y: p.y - p.size, text: "Ouch! Jellyfish", life: 1, color: "#ff8cdc" });
    this.events.hurt?.();
  }

  private checkMissions(): void {
    for (const m of updateMissions(this.missions, this.stats)) {
      this.score += MISSION_BONUS;
      this.banner = { text: "Mission done!", sub: `${m.text}  +${MISSION_BONUS}`, life: 1.3 };
      this.events.mission?.();
    }
  }

  addBubble(x: number, y: number, r: number): void {
    if (this.bubbles.length < 160) this.bubbles.push({ x, y, r, life: 1 });
  }

  private stepEffects(): void {
    const p = this.player;
    if (this.alive && p.y > 0 && this.tick % (this.dash > 0 ? 3 : 14) === 0) this.addBubble(p.x - Math.cos(p.heading) * p.size, p.y, 1.5 + Math.random() * 2.5);
    for (const b of this.bubbles) { b.y -= 0.5 + b.r * 0.12; b.x += Math.sin((b.y + b.r * 50) / 30) * 0.3; b.life -= 0.008; }
    this.bubbles = this.bubbles.filter((b) => b.life > 0 && b.y > 0);
    for (const u of this.popups) { u.y -= 0.7; u.life -= 0.014; }
    this.popups = this.popups.filter((u) => u.life > 0);
    for (const u of this.powerUps) u.age++;
    const p0 = this.player;
    for (const g of this.gulps) {
      g.x += (p0.mouthX() - g.x) * 0.45;
      g.y += (p0.mouthY() - g.y) * 0.45;
      g.size *= 0.72;
    }
    this.gulps = this.gulps.filter((g) => g.size > 1.5);
    if (this.banner && (this.banner.life -= 0.008) <= 0) this.banner = null;
  }
}
