import { LEVELS } from "./levels";

export interface DashSave {
  best: Record<string, number>;
  done: Record<string, boolean>;
  endlessBest: number;
  color: number;
  face: number;
  practice: boolean;
  muted: boolean;
}

const KEY = "pd.save";

export function loadSave(): DashSave {
  const fresh: DashSave = { best: {}, done: {}, endlessBest: 0, color: 0, face: 0, practice: false, muted: false };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh, ...(JSON.parse(raw) as Partial<DashSave>) };
  } catch { /* storage blocked */ }
  return fresh;
}

/** Short summary for the games menu, e.g. "Gravity Garden 64%". */
export function summary(s: DashSave): string {
  const next = LEVELS.find((l) => !s.done[l.id]);
  if (!next) return "All levels done! 🏆";
  const pct = Math.floor(s.best[next.id] ?? 0);
  return pct > 0 ? `${next.name} ${pct}%` : LEVELS.indexOf(next) > 0 ? `${LEVELS.indexOf(next)} levels done` : "";
}

export function writeSave(s: DashSave): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    const text = summary(s);
    if (text) localStorage.setItem("pd.best", text);
  } catch { /* storage blocked */ }
}
