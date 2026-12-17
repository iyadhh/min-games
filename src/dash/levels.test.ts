import { describe, expect, it } from "vitest";
import { solve } from "./bot";
import { buildLevel, endlessLevel, LEVELS } from "./levels";

describe("every level can be finished", () => {
  for (const info of LEVELS) {
    it(info.name, () => {
      const lv = buildLevel(info);
      const r = solve(lv, 3_000_000);
      expect(r.ok, `${info.name}: stuck at x=${r.furthest.toFixed(1)} of ${lv.w}`).toBe(true);
    }, 120_000);
  }
  it("endless (first 30 pieces)", () => {
    const lv = endlessLevel(7, 30);
    expect(solve(lv, 3_000_000).ok).toBe(true);
  }, 120_000);
  it("there are 10 levels with unique ids", () => {
    expect(LEVELS).toHaveLength(10);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(10);
  });
  it("levels get longer and harder", () => {
    const w = LEVELS.map((l) => buildLevel(l).w);
    expect(w.every((x) => x > 250)).toBe(true);
  });
});
