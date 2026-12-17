export type PowerKind = "shield" | "magnet" | "speed" | "frenzy";

export const POWER_TICKS: Record<PowerKind, number> = { shield: 0, magnet: 480, speed: 360, frenzy: 360 };
export const POWER_ICON: Record<PowerKind, string> = { shield: "🛡️", magnet: "🧲", speed: "💨", frenzy: "⭐" };
export const POWER_NAME: Record<PowerKind, string> = { shield: "Bubble shield", magnet: "Magnet", speed: "Speed kelp", frenzy: "FRENZY!" };
const WEIGHTS: [PowerKind, number][] = [["shield", 30], ["magnet", 25], ["speed", 25], ["frenzy", 20]];

export interface PowerUp { kind: PowerKind; x: number; y: number; age: number; }
export interface Krill { x: number; y: number; vx: number; vy: number; }

export function randomPower(rand = Math.random()): PowerKind {
  let r = rand * WEIGHTS.reduce((t, [, w]) => t + w, 0);
  for (const [k, w] of WEIGHTS) {
    if ((r -= w) < 0) return k;
  }
  return "shield";
}

/** The player's active power-ups (ticks left) and shield. */
export class Powers {
  ticks: Record<Exclude<PowerKind, "shield">, number> = { magnet: 0, speed: 0, frenzy: 0 };
  shield = false;

  give(kind: PowerKind): void {
    if (kind === "shield") this.shield = true;
    else this.ticks[kind] = POWER_TICKS[kind];
  }

  has(kind: Exclude<PowerKind, "shield">): boolean {
    return this.ticks[kind] > 0;
  }

  step(): void {
    for (const k of Object.keys(this.ticks) as (keyof Powers["ticks"])[]) if (this.ticks[k] > 0) this.ticks[k]--;
  }
}
