import { normaliseDesign, starterDesign, type Design, type Levels } from "./design";
import type { PartId } from "./parts";
import { reachedAt } from "./destinations";

export interface Progress {
  coins: number;
  unlocked: PartId[];
  levels: Levels;
  stages: number;
  design: Design;
  bestP: number;
  visited: string[];
  runs: number;
}

const KEY = "rk.save";

export function newProgress(): Progress {
  return {
    coins: 0,
    unlocked: ["nose", "tankS", "spark", "decoupler"],
    levels: { nose: 1, tanks: 1, spark: 1, thunder: 1, titan: 1, nova: 1, plasma: 1, ion: 1, fusion: 1, boosters: 1 },
    stages: 1,
    design: starterDesign(),
    bestP: 0,
    visited: [],
    runs: 0,
  };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const fresh = newProgress();
      const saved = JSON.parse(raw) as Partial<Progress>;
      return { ...fresh, ...saved, levels: { ...fresh.levels, ...saved.levels }, design: normaliseDesign(saved.design) };
    }
  } catch { /* storage blocked or bad data */ }
  return newProgress();
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    const far = reachedAt(p.bestP);
    if (far) localStorage.setItem("rk.best", `${far.emoji} ${far.name}`);
  } catch { /* storage blocked */ }
}
