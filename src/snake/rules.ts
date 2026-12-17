import { wrapDx } from "./arena";
import type { Pt } from "./snake";

/** Share of the loser's mass the winner of a head-on bump swallows. */
export const EAT_SHARE = 0.25;
/** Share of a dead snake's mass left behind as pellets. */
export const DROP_SHARE = 1;

export type HeadOnResult = "a" | "b" | "both";

/** Head-to-head: the longer snake wins; equal length means both die. */
export function headOnWinner(massA: number, massB: number): HeadOnResult {
  const a = Math.floor(massA);
  const b = Math.floor(massB);
  if (a === b) return "both";
  return a > b ? "a" : "b";
}

export function circlesTouch(a: Pt, ar: number, b: Pt, br: number): boolean {
  const dx = wrapDx(a.x - b.x);
  const dy = a.y - b.y;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

/** True when a head of radius `r` runs into `body` (head and neck excluded). */
export function hitsBody(head: Pt, r: number, body: Pt[], bodyR: number): boolean {
  for (let i = 3; i < body.length; i++) {
    if (circlesTouch(head, r * 0.8, body[i], bodyR * 0.9)) return true;
  }
  return false;
}

/** "gold" = rare jackpot dot; "remains" = what a dead snake leaves behind. */
export type PelletKind = "normal" | "gold" | "remains";
export interface Pellet { x: number; y: number; value: number; hue: number; kind?: PelletKind; }

/** A fresh food dot: mostly small, some bigger, rarely gold. */
export function randomPelletValue(rand = Math.random()): { value: number; kind: PelletKind } {
  if (rand < 0.02) return { value: 12, kind: "gold" };
  if (rand < 0.1) return { value: 5, kind: "normal" };
  if (rand < 0.3) return { value: 2, kind: "normal" };
  return { value: 1, kind: "normal" };
}

/** Turns a dead snake into pellets laid along its body. */
export function deathPellets(points: Pt[], mass: number, hue: number): Pellet[] {
  const count = Math.max(1, Math.min(points.length, Math.ceil(mass / 5)));
  const step = points.length / count;
  const value = (mass * DROP_SHARE) / count;
  const out: Pellet[] = [];
  for (let i = 0; i < count; i++) {
    const p = points[Math.floor(i * step)];
    out.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y + (Math.random() - 0.5) * 10, value, hue, kind: "remains" });
  }
  return out;
}

/** Radius a pellet is drawn and eaten with. */
export function pelletRadius(value: number): number {
  return 3 + Math.sqrt(value) * 2;
}
