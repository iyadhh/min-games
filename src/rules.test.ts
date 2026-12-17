import { describe, expect, it } from "vitest";
import { FRUITS, LAST_TIER, mergedTier, randomDropTier, DROPPABLE_TIERS } from "./fruits";
import { DangerTimer, Score, WATERMELON_BONUS } from "./rules";

describe("fruits", () => {
  it("grow tier by tier", () => {
    for (let i = 1; i < FRUITS.length; i++) expect(FRUITS[i].radius).toBeGreaterThan(FRUITS[i - 1].radius);
  });
  it("merge into the next tier, watermelons vanish", () => {
    expect(mergedTier(0)).toBe(1);
    expect(mergedTier(LAST_TIER)).toBeNull();
  });
  it("only drop small fruits", () => {
    expect(randomDropTier(() => 0)).toBe(0);
    expect(randomDropTier(() => 0.999)).toBe(DROPPABLE_TIERS - 1);
  });
});

describe("score", () => {
  it("scores the new fruit and multiplies chain merges", () => {
    const s = new Score();
    expect(s.merge(0, 0)).toBe(FRUITS[1].points);
    expect(s.merge(1, 500)).toBe(FRUITS[2].points * 2);
    expect(s.merge(0, 5000)).toBe(FRUITS[1].points);
    expect(s.combo).toBe(1);
  });
  it("gives a bonus for two watermelons", () => {
    expect(new Score().merge(LAST_TIER, 0)).toBe(WATERMELON_BONUS);
  });
});

describe("danger", () => {
  it("ends only after staying over the line", () => {
    const d = new DangerTimer();
    expect(d.update(true, 0)).toBe(0);
    expect(d.update(true, 1000)).toBe(0.5);
    expect(d.update(false, 1500)).toBe(0);
    d.update(true, 2000);
    expect(d.update(true, 4000)).toBe(1);
  });
});
