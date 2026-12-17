export interface Stats {
  fishEaten: number;
  maxDepth: number;
  golden: number;
  evolution: number;
  maxCombo: number;
  powerUps: number;
}

export interface Mission { text: string; goal: number; value: (s: Stats) => number; done: boolean; }

type Template = () => Omit<Mission, "done">;

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

const TEMPLATES: Template[] = [
  () => { const n = pick([15, 25, 40]); return { text: `Eat ${n} fish`, goal: n, value: (s) => s.fishEaten }; },
  () => { const m = pick([300, 600, 800]); return { text: `Dive to ${m} m`, goal: m, value: (s) => s.maxDepth }; },
  () => ({ text: "Eat a golden fish", goal: 1, value: (s) => s.golden }),
  () => { const e = pick([2, 3]); return { text: e === 2 ? "Become a Tiger Shark" : "Become a Great Shark", goal: e, value: (s) => s.evolution }; },
  () => { const c = pick([3, 4, 5]); return { text: `Get a x${c} combo`, goal: c, value: (s) => s.maxCombo }; },
  () => { const n = pick([2, 3]); return { text: `Grab ${n} power-ups`, goal: n, value: (s) => s.powerUps }; },
];

export const MISSION_BONUS = 500;

/** Three different missions for a run. */
export function newMissions(): Mission[] {
  const pool = [...TEMPLATES];
  const out: Mission[] = [];
  while (out.length < 3) {
    const t = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    out.push({ ...t(), done: false });
  }
  return out;
}

/** Marks finished missions; returns the ones finished just now. */
export function updateMissions(missions: Mission[], stats: Stats): Mission[] {
  const fresh: Mission[] = [];
  for (const m of missions) {
    if (!m.done && m.value(stats) >= m.goal) {
      m.done = true;
      fresh.push(m);
    }
  }
  return fresh;
}
