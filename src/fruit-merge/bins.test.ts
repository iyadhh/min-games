import { describe, expect, it } from "vitest";
import { Bins, MAX_BINS, START_BINS, binThreshold } from "./bins";

describe("bins", () => {
  it("start with one and thresholds grow further apart", () => {
    expect(new Bins().count).toBe(START_BINS);
    expect([0, 1, 2, 3, 4].map(binThreshold)).toEqual([300, 750, 1350, 2100, 3000]);
  });
  it("are earned by reaching scores", () => {
    const b = new Bins();
    expect(b.update(299)).toBe(0);
    expect(b.update(300)).toBe(1);
    expect(b.count).toBe(2);
    expect(b.update(300)).toBe(0);
    expect(b.progress(525)).toBeCloseTo(0.5);
  });
  it("never go above the maximum, but thresholds still move on", () => {
    const b = new Bins();
    b.update(5000);
    expect(b.count).toBe(MAX_BINS);
    expect(b.nextAt).toBeGreaterThan(5000);
  });
  it("can only be used when you have one", () => {
    const b = new Bins();
    expect(b.use()).toBe(true);
    expect(b.use()).toBe(false);
    expect(b.count).toBe(0);
  });
});
