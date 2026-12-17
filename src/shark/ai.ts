import type { Creature } from "./creature";
import { OCEAN } from "./ocean";
import { canEat } from "./rules";

/** How a fish acts this tick. `player` is null when there is nobody to chase or flee. */
export function act(f: Creature, player: Creature | null, frenzy: boolean): void {
  if (f.kind === "jelly") {
    f.vx = Math.sin(f.age / 90 + f.id) * 0.25;
    f.vy = Math.sin(f.age / 40 + f.id) * 0.5 - 0.05;
    return;
  }
  const dx = player ? player.x - f.x : 0;
  const dy = player ? player.y - f.y : 0;
  const d = Math.hypot(dx, dy);
  const away = Math.atan2(-dy, -dx);

  if (player && player.y > -20) {
    if (f.kind === "golden" && d < 320) return f.steer(away, 3.7, 0.12);
    const scared = canEat(player.size, f.size, frenzy);
    if (scared && d < 100 + f.size * 2 && f.kind !== "golden") return f.steer(away, 2.3, 0.08);
    if (f.kind === "predator" && canEat(f.size, player.size) && d < 320) {
      if (f.cooldown > 0) f.cooldown--;
      if (f.burst > 0) f.burst--;
      else if (d < 130 && f.cooldown === 0) {
        f.burst = 50;
        f.cooldown = 240;
      }
      const lead = Math.min(25, d / 8);
      return f.steer(Math.atan2(dy + player.vy * lead, dx + player.vx * lead), f.burst > 0 ? 3.8 : 2.5, 0.06);
    }
  }
  wander(f);
}

function wander(f: Creature): void {
  f.wander += (Math.random() - 0.5) * 0.08;
  const m = 80;
  if (f.y < m) f.wander = Math.PI / 2;
  else if (f.y > OCEAN.h - m) f.wander = -Math.PI / 2;
  if (f.x < m) f.wander = 0;
  else if (f.x > OCEAN.w - m) f.wander = Math.PI;
  f.steer(f.wander, f.kind === "golden" ? 1.8 : 1.2, 0.04);
}
