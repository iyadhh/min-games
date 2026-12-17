import { describe, expect, it } from "vitest";
import { MAX_COMBO, canEat, Combo, evolutionIndex, evolutionProgress, EVOLUTIONS, grownSize, isDeadly } from "./rules";
import { newMissions, updateMissions, type Stats } from "./missions";
import { depthMeters, zoneAt } from "./ocean";

describe("eating", () => {
  it("eats fish at least 10% smaller", () => {
    expect(canEat(22, 20)).toBe(true);
    expect(canEat(21, 20)).toBe(false);
  });
  it("biting a fish your size or bigger is deadly", () => {
    expect(isDeadly(20, 20)).toBe(true);
    expect(isDeadly(20, 30)).toBe(true);
    expect(isDeadly(20, 19.5)).toBe(false); // too close to eat, too small to hurt: bump
    expect(isDeadly(20, 10)).toBe(false);
  });
  it("frenzy lets you eat up to 1.5x your size", () => {
    expect(canEat(20, 29, true)).toBe(true);
    expect(canEat(20, 31, true)).toBe(false);
    expect(isDeadly(20, 29, true)).toBe(false);
  });
  it("grows with every bite, more for bigger meals", () => {
    expect(grownSize(20, 10)).toBeGreaterThan(20);
    expect(grownSize(20, 15)).toBeGreaterThan(grownSize(20, 10));
  });
});

describe("combo", () => {
  it("builds on quick bites and caps", () => {
    const c = new Combo();
    expect(c.hit(0)).toBe(1);
    expect(c.hit(1000)).toBe(2);
    for (let i = 0; i < 10; i++) c.hit(1100 + i * 100);
    expect(c.hit(2200)).toBe(MAX_COMBO);
    expect(c.hit(10000)).toBe(1);
  });
});

describe("evolution", () => {
  it("levels up at size thresholds", () => {
    expect(evolutionIndex(14)).toBe(0);
    expect(evolutionIndex(EVOLUTIONS[2].size)).toBe(2);
    expect(evolutionIndex(500)).toBe(EVOLUTIONS.length - 1);
    expect(evolutionProgress(500)).toBe(1);
  });
});

describe("ocean and missions", () => {
  it("has three depth zones", () => {
    expect(zoneAt(100)).toBe("surface");
    expect(zoneAt(2000)).toBe("middle");
    expect(zoneAt(4000)).toBe("deep");
    expect(depthMeters(5000)).toBe(1000);
  });
  it("gives three different missions and completes them once", () => {
    const ms = newMissions();
    expect(new Set(ms.map((m) => m.text)).size).toBe(3);
    const stats: Stats = { fishEaten: 99, maxDepth: 999, golden: 1, evolution: 4, maxCombo: 5, powerUps: 9 };
    expect(updateMissions(ms, stats)).toHaveLength(3);
    expect(updateMissions(ms, stats)).toHaveLength(0);
  });
});
