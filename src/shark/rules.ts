/** You can eat a fish when you are at least this much bigger. */
export const EAT_RATIO = 1.1;
/** During a frenzy you can eat fish up to this much bigger than you. */
export const FRENZY_RATIO = 1.5;
/** Biting a fish you cannot eat kills you when it is at least this big relative to you. */
export const DEADLY_RATIO = 1;
export const COMBO_WINDOW_MS = 1500;
export const MAX_COMBO = 5;
export const START_SIZE = 14;

export function canEat(eater: number, prey: number, frenzy = false): boolean {
  return frenzy ? prey <= eater * FRENZY_RATIO : eater >= prey * EAT_RATIO;
}

/** True when biting `other` would kill you. */
export function isDeadly(me: number, other: number, frenzy = false): boolean {
  return !canEat(me, other, frenzy) && other >= me * DEADLY_RATIO;
}

/** Size after eating a fish of size `prey` (area grows, so big meals count more). */
export function grownSize(size: number, prey: number): number {
  // Past Megalodon size, growth slows down so it never runs away.
  const k = 0.12 * Math.min(1, 65 / size) ** 2;
  return Math.sqrt(size * size + prey * prey * k);
}

export function biteScore(prey: number, zoneMult: number, combo: number): number {
  return Math.max(1, Math.round(prey * zoneMult * combo));
}

export class Combo {
  count = 0;
  private last = -Infinity;

  /** Records a bite and returns the multiplier for it. */
  hit(now: number): number {
    this.count = now - this.last <= COMBO_WINDOW_MS ? this.count + 1 : 1;
    this.last = now;
    return Math.min(this.count, MAX_COMBO);
  }

  active(now: number): boolean {
    return this.count > 1 && now - this.last <= COMBO_WINDOW_MS;
  }
}

export interface Evolution { name: string; size: number; body: string; belly: string; stripes: boolean; }

export const EVOLUTIONS: Evolution[] = [
  { name: "Pup Shark", size: 0, body: "#7fa7c9", belly: "#eef6fb", stripes: false },
  { name: "Reef Shark", size: 22, body: "#5b8db3", belly: "#f1f6f9", stripes: false },
  { name: "Tiger Shark", size: 32, body: "#8a8f62", belly: "#f3f1e4", stripes: true },
  { name: "Great Shark", size: 46, body: "#5d6e7e", belly: "#ffffff", stripes: false },
  { name: "Megalodon", size: 65, body: "#3a4867", belly: "#d9dde8", stripes: true },
];

export function evolutionIndex(size: number): number {
  let i = 0;
  while (i + 1 < EVOLUTIONS.length && size >= EVOLUTIONS[i + 1].size) i++;
  return i;
}

/** 0..1 progress toward the next evolution (1 at the last one). */
export function evolutionProgress(size: number): number {
  const i = evolutionIndex(size);
  if (i === EVOLUTIONS.length - 1) return 1;
  const a = i === 0 ? START_SIZE : EVOLUTIONS[i].size;
  const b = EVOLUTIONS[i + 1].size;
  return Math.max(0, Math.min(1, (size - a) / (b - a)));
}
