import { Creature, GOLDEN, JELLY, speciesFor } from "./creature";
import { randomPower, type Krill, type PowerUp } from "./items";
import { OCEAN, zoneAt } from "./ocean";

export interface Population {
  fish: Creature[];
  krill: Krill[];
  powerUps: PowerUp[];
}

const FISH_TARGET = 95;
const JELLY_TARGET = 7;
const KRILL_TARGET = 100;
const POWER_TARGET = 3;
const DESPAWN = 450;

/** Half the visible area in world units. */
export interface View { w: number; h: number; }

/** A spot just outside the visible screen (or anywhere around it when `inside` is set), in the water. */
function offscreen(cx: number, cy: number, v: View, inside = false): { x: number; y: number } {
  const m = 40 + Math.random() * 260;
  let x: number;
  let y: number;
  if (inside) {
    x = cx + (Math.random() * 2 - 1) * (v.w + 250);
    y = cy + (Math.random() * 2 - 1) * (v.h + 250);
  } else if (Math.random() < v.h / (v.w + v.h)) {
    // left or right of the screen (the long sides of a portrait phone)
    x = cx + (Math.random() < 0.5 ? -1 : 1) * (v.w + m);
    y = cy + (Math.random() * 2 - 1) * (v.h + m);
  } else {
    x = cx + (Math.random() * 2 - 1) * (v.w + m);
    y = cy + (Math.random() < 0.5 ? -1 : 1) * (v.h + m);
  }
  return { x, y: Math.max(40, Math.min(OCEAN.h - 40, y)) };
}

/** Fish size near the player: mostly food, some rivals, a few monsters (more in the deep). */
export function spawnSize(player: number, y: number, rand = Math.random): number {
  const z = zoneAt(y);
  const [small, similar, bigMax] = z === "surface" ? [0.72, 0.9, 2.2] : z === "middle" ? [0.62, 0.85, 2.6] : [0.52, 0.76, 3];
  const r = rand();
  const rel = r < small ? 0.35 + rand() * 0.5 : r < similar ? 0.92 + rand() * 0.4 : 1.4 + rand() * (bigMax - 1.4);
  return Math.max(5, player * rel);
}

/** One fish, or a school of small fish swimming together. */
export function spawnFish(player: Creature, view: View, inside = false): Creature[] {
  let p = offscreen(player.x, player.y, view, inside);
  const size = spawnSize(player.size, p.y);
  const species = speciesFor(size, player.size, zoneAt(p.y));
  const hunter = size > player.size * 1.1 && Math.random() < 0.45;
  // Hunters start further out, so their warning arrow shows before they arrive.
  if (hunter) p = offscreen(player.x, player.y, { w: view.w + 350, h: view.h + 250 });
  if (!hunter && size < player.size * 0.85 && Math.random() < 0.45) {
    const heading = Math.random() * Math.PI * 2;
    return Array.from({ length: 4 + Math.floor(Math.random() * 5) }, () => {
      const f = new Creature("fish", species, size * (0.85 + Math.random() * 0.3), p.x + (Math.random() - 0.5) * size * 8, Math.max(30, p.y + (Math.random() - 0.5) * size * 6));
      f.wander = heading + (Math.random() - 0.5) * 0.3;
      f.heading = f.wander;
      return f;
    });
  }
  const f = new Creature(hunter ? "predator" : "fish", species, size, p.x, p.y);
  f.heading = f.wander;
  return [f];
}

/** Keeps the ocean around the player full, and removes what drifted far away. */
export function topUp(pop: Population, player: Creature, view: View, tick: number, inside = false): void {
  const far = (x: number, y: number) => Math.abs(x - player.x) > view.w + DESPAWN || Math.abs(y - player.y) > view.h + DESPAWN;
  pop.fish = pop.fish.filter((f) => f.alive && !far(f.x, f.y) && !(f.kind === "golden" && f.age > 1500));
  pop.krill = pop.krill.filter((k) => !far(k.x, k.y));
  pop.powerUps = pop.powerUps.filter((p) => !far(p.x, p.y) && p.age < 2400);

  const count = (k: string) => pop.fish.filter((f) => f.kind === k).length;
  // Refill steadily (not instantly), so the ocean stays busy without an endless buffet.
  if ((inside || tick % 4 === 0) && pop.fish.length - count("jelly") < FISH_TARGET) pop.fish.push(...spawnFish(player, view, inside));
  if (!inside && count("jelly") < JELLY_TARGET && tick % 30 === 0) {
    const p = offscreen(player.x, player.y, view, inside);
    if (p.y > 500) pop.fish.push(new Creature("jelly", JELLY, Math.max(14, player.size * (0.6 + Math.random() * 0.5)), p.x, p.y));
  }
  if (count("golden") === 0 && tick % 600 === 300 && Math.random() < 0.6) {
    const p = offscreen(player.x, player.y, view);
    pop.fish.push(new Creature("golden", GOLDEN, player.size * 0.6, p.x, p.y));
  }
  if (pop.krill.length < KRILL_TARGET && tick % 20 === 0) {
    const c = offscreen(player.x, player.y, view, inside);
    for (let i = 0; i < 10; i++) {
      pop.krill.push({ x: c.x + (Math.random() - 0.5) * 80, y: Math.max(20, c.y + (Math.random() - 0.5) * 80), vx: 0, vy: 0 });
    }
  }
  if (pop.powerUps.length < POWER_TARGET && tick % 240 === 0) {
    const p = offscreen(player.x, player.y, view);
    pop.powerUps.push({ kind: randomPower(), x: p.x, y: p.y, age: 0 });
  }
}
