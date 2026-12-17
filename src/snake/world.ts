import { think } from "./bots";
import { EAT_SHARE, circlesTouch, deathPellets, headOnWinner, hitsBody, pelletRadius, randomPelletValue, type Pellet } from "./rules";
import { Snake, START_MASS, type Pt, type SnakeStyle } from "./snake";

import { ARENA, wrapDx, wrapX } from "./arena";
export { ARENA };
const PELLET_TARGET = 950;
const BOT_COUNT = 16;

const NAMES = ["Kiwi", "Noodle", "Ziggy", "Pickle", "Mango", "Bolt", "Sprout", "Jelly", "Taco", "Pixel", "Wasabi", "Biscuit", "Rocket", "Tofu"];
const STYLES: [string, string][] = [
  ["#ff595e", "#ffca3a"], ["#8ac926", "#1982c4"], ["#6a4c93", "#f15bb5"], ["#00bbf9", "#00f5d4"],
  ["#ff924c", "#ffffff"], ["#c77dff", "#7b2cbf"], ["#52b788", "#d8f3dc"], ["#f72585", "#4cc9f0"],
  ["#ffd60a", "#003566"], ["#e76f51", "#2a9d8f"], ["#90e0ef", "#0077b6"], ["#f4a261", "#264653"],
];
export const PLAYER_STYLE: SnakeStyle = { name: "You", color: "#fb8500", stripe: "#ffb703" };

export interface Popup { x: number; y: number; text: string; life: number; }

export class World {
  snakes: Snake[] = [];
  pellets: Pellet[] = [];
  player: Snake | null = null;
  popups: Popup[] = [];
  tick = 0;
  playerSpawnTick = 0;
  /** Called when the player swallows or traps another snake. */
  onPlayerKill: (victim: Snake) => void = () => {};
  onPlayerDeath: (killer: Snake | null, swallowed: boolean) => void = () => {};
  onPlayerEat: (value: number) => void = () => {};
  private nextId = 1;

  constructor(withPlayer: boolean) {
    for (let i = 0; i < PELLET_TARGET; i++) this.addPellet();
    for (let i = 0; i < BOT_COUNT; i++) this.snakes.push(this.makeBot(i, 15 + Math.random() * 110));
    if (withPlayer) {
      const p = this.safeSpot();
      this.player = new Snake(this.nextId++, PLAYER_STYLE, true, START_MASS, p.x, p.y, -Math.PI / 2);
      this.snakes.push(this.player);
    }
  }

  addPellet(x?: number, y?: number, value?: number, hue?: number): void {
    const m = 70;
    const roll = value === undefined ? randomPelletValue() : { value, kind: "normal" as const };
    this.pellets.push({
      x: x === undefined ? Math.random() * ARENA.w : wrapX(x),
      y: y ?? m + Math.random() * (ARENA.h - m * 2),
      value: roll.value,
      hue: roll.kind === "gold" ? 48 : hue ?? Math.floor(Math.random() * 360),
      kind: roll.kind,
    });
  }

  private makeBot(slot: number, mass: number): Snake {
    const [color, stripe] = STYLES[slot % STYLES.length];
    const name = NAMES[Math.floor(Math.random() * NAMES.length)];
    const p = this.safeSpot();
    const s = new Snake(this.nextId++, { name, color, stripe }, false, mass, p.x, p.y, Math.random() * Math.PI * 2);
    s.thinkAt = slot;
    return s;
  }

  /** A random spot far from every snake. */
  safeSpot(): Pt {
    let best: Pt = { x: ARENA.w / 2, y: ARENA.h / 2 };
    let bestD = -1;
    for (let i = 0; i < 25; i++) {
      const p = { x: Math.random() * ARENA.w, y: 200 + Math.random() * (ARENA.h - 400) };
      let d = Infinity;
      for (const s of this.snakes) {
        if (!s.alive) continue;
        for (let j = 0; j < s.points.length; j += 4) d = Math.min(d, Math.hypot(wrapDx(s.points[j].x - p.x), s.points[j].y - p.y));
      }
      if (d > bestD) { bestD = d; best = p; }
    }
    return best;
  }

  step(): void {
    this.tick++;
    for (const s of this.snakes) if (s.alive && !s.isPlayer) think(s, this);
    const drop = (x: number, y: number, v: number) => this.addPellet(x, y, v);
    for (const s of this.snakes) {
      if (!s.alive) continue;
      // Very big snakes shrink slowly, so nobody stays on top forever.
      if (s.mass > 150) s.mass -= (s.mass - 150) * 0.0006;
      s.step(drop);
    }

    for (const s of this.snakes) {
      if (!s.alive) continue;
      const h = s.head;
      const r = s.radius;
      if (h.y < r || h.y > ARENA.h - r) this.kill(s, null, false);
    }
    this.eatPellets();
    this.collide();

    for (let i = 0; i < this.snakes.length; i++) {
      const s = this.snakes[i];
      if (!s.alive && !s.isPlayer && this.tick >= s.respawnAt) this.snakes[i] = this.makeBot(i, 15 + Math.random() * 40);
    }
    for (let i = 0; i < 3 && this.pellets.length < PELLET_TARGET; i++) this.addPellet();
    for (const p of this.popups) { p.y -= 0.6; p.life -= 0.012; }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  private eatPellets(): void {
    for (const s of this.snakes) {
      if (!s.alive) continue;
      const h = s.head;
      const r = s.radius;
      const pull = r + 28;
      for (let i = this.pellets.length - 1; i >= 0; i--) {
        const p = this.pellets[i];
        const dx = wrapDx(h.x - p.x);
        const dy = h.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > pull * pull) continue;
        const eat = r + pelletRadius(p.value);
        if (d2 < eat * eat) {
          s.grow(p.value);
          this.pellets[i] = this.pellets[this.pellets.length - 1];
          this.pellets.pop();
          if (s.isPlayer) {
            this.onPlayerEat(p.value);
            if (p.value >= 5) this.popups.push({ x: p.x, y: p.y - 14, text: `+${Math.round(p.value)}`, life: 0.7 });
          }
        } else {
          const d = Math.sqrt(d2);
          p.x = wrapX(p.x + (dx / d) * 2.5);
          p.y += (dy / d) * 2.5;
        }
      }
    }
  }

  private collide(): void {
    const alive = this.snakes.filter((s) => s.alive);
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i];
        const b = alive[j];
        if (!a.alive || !b.alive || !circlesTouch(a.head, a.radius, b.head, b.radius)) continue;
        const w = headOnWinner(a.mass, b.mass);
        if (w === "a") this.kill(b, a, true);
        else if (w === "b") this.kill(a, b, true);
        else { this.kill(a, b, false); this.kill(b, a, false); }
      }
    }
    for (const a of alive) {
      if (!a.alive) continue;
      for (const b of alive) {
        if (a === b || !b.alive) continue;
        const reach = b.points.length * b.spacing + b.radius + a.radius;
        const dx = wrapDx(a.head.x - b.head.x);
        const dy = a.head.y - b.head.y;
        if (dx * dx + dy * dy > reach * reach) continue;
        if (hitsBody(a.head, a.radius, b.points, b.radius)) { this.kill(a, b, false); break; }
      }
    }
  }

  private kill(victim: Snake, killer: Snake | null, swallowed: boolean): void {
    if (!victim.alive) return;
    victim.alive = false;
    victim.respawnAt = this.tick + 120 + Math.floor(Math.random() * 120);
    const hue = Math.floor(Math.random() * 360);
    this.pellets.push(...deathPellets(victim.points, victim.mass, hue));
    if (killer) {
      killer.kills++;
      if (swallowed) killer.grow(victim.mass * EAT_SHARE);
      if (killer.isPlayer) {
        const h = killer.head;
        this.popups.push({ x: h.x, y: h.y - 30, text: swallowed ? `You ate ${victim.style.name}!` : `${victim.style.name} crashed into you!`, life: 1 });
        this.onPlayerKill(victim);
      }
    }
    if (victim.isPlayer) this.onPlayerDeath(killer, swallowed);
  }

  /** Alive snakes, longest first. */
  ranking(): Snake[] {
    return this.snakes.filter((s) => s.alive).sort((a, b) => b.mass - a.mass);
  }
}
