import { Creature, GOLDEN, JELLY, speciesFor } from "./creature";
import { randomPower, type Krill, type PowerUp } from "./items";
import { OCEAN, zoneAt } from "./ocean";

export interface Population {
  fish: Creature[];
  krill: Krill[];
  powerUps: PowerUp[];
}

const FISH_TARGET = 38;
const JELLY_TARGET = 5;
const KRILL_TARGET = 50;
const POWER_TARGET = 2;
const DESPAWN = 700;

/** A spot just outside the screen around (cx, cy), inside the water. */
function offscreen(cx: number, cy: number, view: number): { x: number; y: number } {
  const a = Math.random() * Math.PI * 2;
  const d = view + 80 + Math.random() * 350;
  return {
    x: Math.max(40, Math.min(OCEAN.w - 40, cx + Math.cos(a) * d)),
    y: Math.max(40, Math.min(OCEAN.h - 40, cy + Math.sin(a) * d)),
  };
}

/** Fish size near the player: mostly food, some rivals, a few monsters (more in the deep). */
export function spawnSize(player: number, y: number, rand = Math.random): number {
  const z = zoneAt(y);
  const [small, similar, bigMax] = z === "surface" ? [0.72, 0.9, 2.2] : z === "middle" ? [0.62, 0.85, 2.6] : [0.52, 0.76, 3];
  const r = rand();
  const rel = r < small ? 0.35 + rand() * 0.5 : r < similar ? 0.92 + rand() * 0.4 : 1.4 + rand() * (bigMax - 1.4);
  return Math.max(5, player * rel);
}

export function spawnFish(player: Creature, view: number): Creature {
  const p = offscreen(player.x, player.y, view);
  const size = spawnSize(player.size, p.y);
  const species = speciesFor(size, player.size, zoneAt(p.y));
  const hunter = size > player.size * 1.1 && Math.random() < 0.45;
  const f = new Creature(hunter ? "predator" : "fish", species, size, p.x, p.y);
  f.heading = f.wander;
  return f;
}

/** Keeps the ocean around the player full, and removes what drifted far away. */
export function topUp(pop: Population, player: Creature, view: number, tick: number): void {
  const far = (x: number, y: number) => Math.hypot(x - player.x, y - player.y) > DESPAWN + view;
  pop.fish = pop.fish.filter((f) => f.alive && !far(f.x, f.y) && !(f.kind === "golden" && f.age > 1500));
  pop.krill = pop.krill.filter((k) => !far(k.x, k.y));
  pop.powerUps = pop.powerUps.filter((p) => !far(p.x, p.y) && p.age < 2400);

  const count = (k: string) => pop.fish.filter((f) => f.kind === k).length;
  for (let i = 0; i < 3 && pop.fish.length - count("jelly") < FISH_TARGET; i++) pop.fish.push(spawnFish(player, view));
  if (count("jelly") < JELLY_TARGET && tick % 30 === 0) {
    const p = offscreen(player.x, player.y, view);
    if (p.y > 500) pop.fish.push(new Creature("jelly", JELLY, Math.max(14, player.size * (0.6 + Math.random() * 0.5)), p.x, p.y));
  }
  if (count("golden") === 0 && tick % 600 === 300 && Math.random() < 0.6) {
    const p = offscreen(player.x, player.y, view * 0.6);
    pop.fish.push(new Creature("golden", GOLDEN, player.size * 0.6, p.x, p.y));
  }
  if (pop.krill.length < KRILL_TARGET && tick % 20 === 0) {
    const c = offscreen(player.x, player.y, view);
    for (let i = 0; i < 10; i++) {
      pop.krill.push({ x: c.x + (Math.random() - 0.5) * 80, y: Math.max(20, c.y + (Math.random() - 0.5) * 80), vx: 0, vy: 0 });
    }
  }
  if (pop.powerUps.length < POWER_TARGET && tick % 240 === 0) {
    const p = offscreen(player.x, player.y, view * 0.5);
    pop.powerUps.push({ kind: randomPower(), x: p.x, y: p.y, age: 0 });
  }
}
