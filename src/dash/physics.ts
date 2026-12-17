import { BLOCK, H, SPIKE_DOWN, SPIKE_SMALL, SPIKE_UP, tileAt, type Level } from "./level";

/** Units are tiles and seconds. */
export const SPEEDS = [8.4, 10.4, 12.9];
export const GRAVITY = 88;
export const JUMP = 19.5;
export const PAD = 26.5;
export const RING = 18.5;
export const FLY_UP = 62;
export const FLY_DOWN = 50;
export const FLY_MAX = 8.5;
export const DT = 1 / 240;
/** A tap this recent (seconds) still triggers a ring you fly into. */
export const RING_WINDOW = 0.12;

export interface Player {
  x: number;
  y: number;
  vy: number;
  grav: 1 | -1;
  mode: "cube" | "fly";
  speed: number;
  onGround: boolean;
  dead: boolean;
  done: boolean;
  hold: boolean;
  pressT: number;
  t: number;
  jumps: number;
  /** Visual rotation of the cube (radians). */
  rot: number;
  /** Objects already used this attempt (pads, rings, portals). */
  used: Uint8Array;
}

export function newPlayer(lv: Level): Player {
  return { x: 0, y: 0, vy: 0, grav: 1, mode: "cube", speed: 1, onGround: true, dead: false, done: false, hold: false, pressT: -1, t: 0, jumps: 0, rot: 0, used: new Uint8Array(lv.objs.length) };
}

export function clonePlayer(p: Player): Player {
  return { ...p, used: p.used.slice() };
}

const overlap = (ax0: number, ax1: number, ay0: number, ay1: number, bx0: number, bx1: number, by0: number, by1: number) =>
  ax0 < bx1 && ax1 > bx0 && ay0 < by1 && ay1 > by0;

/** Advances the player by one physics step (DT). */
export function step(p: Player, lv: Level, hold: boolean): void {
  if (p.dead || p.done) return;
  if (hold && !p.hold) p.pressT = p.t;
  p.hold = hold;
  p.t += DT;
  const prevY = p.y;

  if (p.mode === "cube") {
    if (hold && p.onGround) { p.vy = JUMP * p.grav; p.onGround = false; p.jumps++; }
    p.vy -= GRAVITY * p.grav * DT;
    p.vy = Math.max(-32, Math.min(32, p.vy));
  } else {
    p.vy += (hold ? FLY_UP : -FLY_DOWN) * p.grav * DT;
    p.vy = Math.max(-FLY_MAX, Math.min(FLY_MAX, p.vy));
  }
  p.y += p.vy * DT;
  p.x += SPEEDS[p.speed] * DT;
  const wasGround = p.onGround;
  p.onGround = false;

  // floor and ceiling are always safe to stand on
  if (p.y < 0) { p.y = 0; if (p.vy < 0) p.vy = 0; if (p.grav === 1) p.onGround = true; }
  if (p.y > H - 1) { p.y = H - 1; if (p.vy > 0) p.vy = 0; if (p.grav === -1) p.onGround = true; }

  // blocks: land on top (or underneath when flipped), crash into the sides
  const x0 = p.x + 0.05;
  const x1 = p.x + 0.95;
  for (let cx = Math.floor(x0); cx <= Math.floor(x1); cx++) {
    for (let cy = Math.floor(p.y); cy <= Math.floor(p.y + 0.999); cy++) {
      if (tileAt(lv, cx, cy) !== BLOCK || !overlap(x0, x1, p.y, p.y + 1, cx, cx + 1, cy, cy + 1)) continue;
      const fromAbove = prevY >= cy + 1 - 0.12;
      const fromBelow = prevY + 1 <= cy + 0.12;
      if (fromAbove && (p.vy <= 0 || p.mode === "fly")) {
        p.y = cy + 1;
        p.vy = Math.max(0, p.vy);
        if (p.grav === 1) p.onGround = true;
      } else if (fromBelow && (p.vy >= 0 || p.mode === "fly")) {
        p.y = cy - 1;
        p.vy = Math.min(0, p.vy);
        if (p.grav === -1) p.onGround = true;
      } else {
        p.dead = true;
        return;
      }
    }
  }

  // spikes (forgiving hitboxes)
  const px0 = p.x + 0.12;
  const px1 = p.x + 0.88;
  const py0 = p.y + 0.12;
  const py1 = p.y + 0.88;
  for (let cx = Math.floor(px0); cx <= Math.floor(px1); cx++) {
    for (let cy = Math.floor(py0); cy <= Math.floor(py1); cy++) {
      const t = tileAt(lv, cx, cy);
      const hit =
        (t === SPIKE_UP && overlap(px0, px1, py0, py1, cx + 0.3, cx + 0.7, cy, cy + 0.5)) ||
        (t === SPIKE_DOWN && overlap(px0, px1, py0, py1, cx + 0.3, cx + 0.7, cy + 0.5, cy + 1)) ||
        (t === SPIKE_SMALL && overlap(px0, px1, py0, py1, cx + 0.3, cx + 0.7, cy, cy + 0.28));
      if (hit) { p.dead = true; return; }
    }
  }

  // pads, rings and portals
  for (let cx = Math.floor(p.x) - 1; cx <= Math.floor(p.x) + 1; cx++) {
    if (cx < 0 || cx >= lv.w) continue;
    for (const id of lv.byCol[cx]) {
      if (p.used[id]) continue;
      const o = lv.objs[id];
      switch (o.kind) {
        case "pad":
          if (overlap(p.x, p.x + 1, p.y, p.y + 1, o.x, o.x + 1, o.y, o.y + 0.35)) {
            p.used[id] = 1;
            p.vy = PAD * p.grav;
            p.onGround = false;
          }
          break;
        case "ring": {
          const near = Math.hypot(p.x + 0.5 - (o.x + 0.5), p.y + 0.5 - (o.y + 0.5)) < 1.15;
          if (near && hold && p.t - p.pressT <= RING_WINDOW) {
            p.used[id] = 1;
            p.vy = (p.mode === "fly" ? FLY_MAX : RING) * p.grav;
            p.onGround = false;
            p.jumps++;
          }
          break;
        }
        default:
          if (!overlap(p.x, p.x + 1, p.y, p.y + 1, o.x + 0.1, o.x + 0.9, o.y - 1, o.y + 2)) break;
          p.used[id] = 1;
          if (o.kind === "gravity" || o.kind === "normal") {
            const g = o.kind === "gravity" ? -1 : 1;
            if (g !== p.grav) { p.grav = g; p.vy *= 0.5; p.onGround = false; }
          } else if (o.kind === "fly" || o.kind === "cube") {
            p.mode = o.kind;
            p.vy *= 0.4;
          } else p.speed = o.kind === "slow" ? 0 : o.kind === "mid" ? 1 : 2;
      }
    }
  }

  // looks: spin in the air, snap flat on landing
  if (p.mode === "cube") {
    if (p.onGround) p.rot = Math.round(p.rot / (Math.PI / 2)) * (Math.PI / 2);
    else p.rot += 7.2 * DT * p.grav;
  } else p.rot = Math.atan2(-p.vy, SPEEDS[p.speed]) * 0.6;
  void wasGround;

  if (p.x >= lv.w - 1) p.done = true;
}

/** 0..100 progress through the level. */
export function progress(p: Player, lv: Level): number {
  return Math.max(0, Math.min(100, (p.x / (lv.w - 1)) * 100));
}
