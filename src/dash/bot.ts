import type { Level } from "./level";
import { clonePlayer, newPlayer, step, type Player } from "./physics";

const STEPS_PER_DECISION = 8;

interface Node { p: Player; parent: Node | null; hold: boolean; }

/** Searches for a run that finishes the level (hold / release every 1/30 s). Used to prove levels are beatable. */
export function solve(lv: Level, maxNodes = 400_000): { ok: boolean; furthest: number; inputs: boolean[] } {
  const seen = new Set<string>();
  const stack: Node[] = [{ p: newPlayer(lv), parent: null, hold: false }];
  let furthest = 0;
  let nodes = 0;
  while (stack.length && nodes < maxNodes) {
    const n = stack.pop()!;
    nodes++;
    // explore "release" first (pushed last), then "hold"
    for (const hold of [true, false]) {
      const p = clonePlayer(n.p);
      for (let i = 0; i < STEPS_PER_DECISION && !p.dead && !p.done; i++) step(p, lv, hold);
      if (p.dead) continue;
      furthest = Math.max(furthest, p.x);
      const child: Node = { p, parent: n, hold };
      if (p.done) {
        const inputs: boolean[] = [];
        for (let c: Node | null = child; c && c.parent; c = c.parent) inputs.push(c.hold);
        return { ok: true, furthest, inputs: inputs.reverse() };
      }
      const key = `${Math.round(p.x * 6)},${Math.round(p.y * 6)},${Math.round(p.vy / 2)},${p.grav},${p.mode},${p.speed},${p.onGround ? 1 : 0},${p.hold ? 1 : 0}`;
      if (seen.has(key)) continue;
      seen.add(key);
      stack.push(child);
    }
  }
  return { ok: false, furthest, inputs: [] };
}
