import type { Snake } from "./snake";
import { wrapAngle } from "./snake";
import type { World } from "./world";
import { ARENA, wrapDx } from "./arena";

/** Bots leave a new player alone for 4 seconds. */
export const GRACE_TICKS = 240;
const OFFSETS = [0, -0.5, 0.5, -1.1, 1.1, -1.8, 1.8];

/** How dangerous a point is for `bot`: walls and other snakes' bodies. */
function danger(bot: Snake, world: World, x: number, y: number): number {
  const r = bot.radius;
  const m = r + 25;
  let d = 0;
  if (y < m || y > ARENA.h - m) d += 10;
  for (const s of world.snakes) {
    if (s === bot || !s.alive) continue;
    const reach = s.points.length * s.spacing + 200;
    if (Math.abs(wrapDx(s.head.x - x)) > reach || Math.abs(s.head.y - y) > reach) continue;
    const near = s.radius + r + 14;
    for (let i = 0; i < s.points.length; i += 2) {
      const p = s.points[i];
      const dx = wrapDx(p.x - x);
      const dy = p.y - y;
      if (dx * dx + dy * dy < near * near) { d += i < 3 && s.mass < bot.mass ? 0 : 5; break; }
    }
  }
  return d;
}

/** Picks a new direction for a bot every few ticks. */
export function think(bot: Snake, world: World): void {
  if (world.tick < bot.thinkAt) return;
  bot.thinkAt = world.tick + 5 + Math.floor(Math.random() * 4);
  const h = bot.head;
  const look = 45 + bot.radius * 3;

  const score = (off: number) => {
    const a = bot.angle + off;
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    return danger(bot, world, h.x + cx * look * 0.5, h.y + cy * look * 0.5) * 2 + danger(bot, world, h.x + cx * look, h.y + cy * look);
  };
  if (score(0) > 0) {
    let best = 0;
    let bestScore = Infinity;
    for (const off of OFFSETS) {
      const sc = score(off) + Math.abs(off) * 0.1;
      if (sc < bestScore) { bestScore = sc; best = off; }
    }
    bot.target = bot.angle + best * 1.4;
    bot.boosting = false;
    return;
  }

  // Run from bigger heads, chase smaller ones (not every time, and never a player who just spawned).
  const hunt = Math.random() < 0.55;
  for (const s of world.snakes) {
    if (s === bot || !s.alive) continue;
    if (s.isPlayer && world.tick - world.playerSpawnTick < GRACE_TICKS) continue;
    const dx = wrapDx(s.head.x - h.x);
    const dy = s.head.y - h.y;
    const d = Math.hypot(dx, dy);
    if (s.mass > bot.mass * 1.1 && d < 160) {
      bot.target = Math.atan2(-dy, -dx);
      bot.boosting = bot.mass > 30 && Math.random() < 0.4;
      return;
    }
    if (hunt && bot.mass > s.mass * 1.25 && d < 240) {
      bot.target = Math.atan2(dy + Math.sin(s.angle) * 30, dx + Math.cos(s.angle) * 30);
      bot.boosting = d < 160 && bot.mass > 40 && Math.random() < 0.5;
      return;
    }
  }

  bot.boosting = false;
  let bestFood = -1;
  for (const p of world.pellets) {
    const dx = wrapDx(p.x - h.x);
    const dy = p.y - h.y;
    if (Math.abs(dx) > 250 || Math.abs(dy) > 250) continue;
    const ahead = Math.cos(wrapAngle(Math.atan2(dy, dx) - bot.angle));
    const v = (p.value * (1.5 + ahead)) / (Math.hypot(dx, dy) + 20);
    if (v > bestFood) { bestFood = v; bot.target = Math.atan2(dy, dx); }
  }
  if (bestFood < 0) bot.target = bot.angle + (Math.random() - 0.5) * 0.9;
}
