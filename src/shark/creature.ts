import type { Zone } from "./ocean";

export type Kind = "player" | "fish" | "predator" | "golden" | "jelly";

export interface Species {
  name: string;
  body: string;
  belly: string;
  fin: string;
  /** Body length relative to a plain fish. */
  long: number;
  stripes?: string;
  /** Deep fish glow in the dark. */
  glow?: string;
}

const SMALL: Species[] = [
  { name: "Sardine", body: "#8fb3c9", belly: "#e8f2f7", fin: "#6d93ab", long: 1.15 },
  { name: "Clownfish", body: "#ff8c2a", belly: "#ffd0a0", fin: "#1d1d1d", long: 1, stripes: "#ffffff" },
  { name: "Blue Tang", body: "#2f6fe4", belly: "#5d93f0", fin: "#ffd23f", long: 1 },
  { name: "Butterflyfish", body: "#ffd23f", belly: "#fff1b0", fin: "#1d1d1d", long: 0.9, stripes: "#1d1d1d" },
];
const MEDIUM: Species[] = [
  { name: "Snapper", body: "#e5484d", belly: "#ffb3a7", fin: "#c0302f", long: 1.05 },
  { name: "Mackerel", body: "#3a7d6e", belly: "#d9efe8", fin: "#2c5d52", long: 1.25, stripes: "#264f45" },
  { name: "Grouper", body: "#8b6a4f", belly: "#d8c2a8", fin: "#6b4f3a", long: 1.05 },
];
const BIG: Species[] = [
  { name: "Barracuda", body: "#9aa7b4", belly: "#e9eef2", fin: "#5d6975", long: 1.7 },
  { name: "Tuna", body: "#2b4a7d", belly: "#cfd9e8", fin: "#f2c14e", long: 1.3 },
  { name: "Rival Shark", body: "#6b7280", belly: "#f1f1f1", fin: "#4b5563", long: 1.5 },
];
const DEEP: Species[] = [
  { name: "Anglerfish", body: "#3b2f4a", belly: "#5b4a6e", fin: "#2a2134", long: 0.95, glow: "#9ef6ff" },
  { name: "Lanternfish", body: "#1f3352", belly: "#3d5a80", fin: "#16253d", long: 1.1, glow: "#7dffb0" },
  { name: "Viperfish", body: "#2c2a3d", belly: "#48455f", fin: "#1c1b28", long: 1.4, glow: "#ff7de9" },
];
export const GOLDEN: Species = { name: "Golden Fish", body: "#ffcf33", belly: "#fff3b0", fin: "#e0a100", long: 1 };
export const JELLY: Species = { name: "Jellyfish", body: "rgba(255,140,220,0.55)", belly: "#ffd6f2", fin: "#ff8cdc", long: 1 };
export const PLAYER: Species = { name: "You", body: "#7fa7c9", belly: "#eef6fb", fin: "#5b7f9f", long: 1.6 };

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export function speciesFor(size: number, playerSize: number, zone: Zone): Species {
  if (zone === "deep" && Math.random() < 0.6) return pick(DEEP);
  const rel = size / playerSize;
  return rel < 0.7 ? pick(SMALL) : rel < 1.3 ? pick(MEDIUM) : pick(BIG);
}

let nextId = 1;

export class Creature {
  readonly id = nextId++;
  vx = 0;
  vy = 0;
  heading = 0;
  facing = 1;
  alive = true;
  mouth = 0;
  wander = Math.random() * Math.PI * 2;
  /** Ticks left of a predator's burst / cooldown. */
  burst = 0;
  cooldown = 0;
  age = 0;

  constructor(public kind: Kind, public species: Species, public size: number, public x: number, public y: number) {}

  /** Point at the front of the head, where bites happen. */
  mouthX(): number { return this.x + Math.cos(this.heading) * this.size * 0.9 * this.species.long; }
  mouthY(): number { return this.y + Math.sin(this.heading) * this.size * 0.9 * this.species.long; }

  /** Eases velocity toward `angle` at `speed`. */
  steer(angle: number, speed: number, accel = 0.08): void {
    this.vx += (Math.cos(angle) * speed - this.vx) * accel;
    this.vy += (Math.sin(angle) * speed - this.vy) * accel;
  }

  move(): void {
    this.x += this.vx;
    this.y += this.vy;
    this.age++;
    if (this.mouth > 0) this.mouth--;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > 0.05) this.heading = Math.atan2(this.vy, this.vx);
    if (this.vx > 0.15) this.facing = 1;
    else if (this.vx < -0.15) this.facing = -1;
  }
}
