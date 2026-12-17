import { describe, expect, it } from "vitest";
import { solve } from "./bot";
import { H, parseLevel } from "./level";
import { newPlayer, progress, step } from "./physics";

const lvl = (bottom: string[], extraTop: string[] = []) => {
  const w = Math.max(...bottom.map((r) => r.length), ...extraTop.map((r) => r.length)) + 20;
  const rows = [...extraTop, ...Array.from({ length: H - bottom.length - extraTop.length }, () => ""), ...bottom].map((r) => ("..........." + r).padEnd(w, "."));
  return parseLevel(rows, { id: "t", name: "t", bpm: 120, hue: 0 });
};
const run = (lv: ReturnType<typeof lvl>, hold: (t: number) => boolean, seconds = 5) => {
  const p = newPlayer(lv);
  for (let i = 0; i < seconds * 240 && !p.dead && !p.done; i++) step(p, lv, hold(p.t));
  return p;
};

describe("cube", () => {
  it("runs to the finish on flat ground", () => {
    const lv = lvl(["......"]);
    const p = run(lv, () => false);
    expect(p.done).toBe(true);
    expect(progress(p, lv)).toBe(100);
  });
  it("dies on a spike without jumping, clears it with a jump", () => {
    const lv = lvl(["...^..."]);
    expect(run(lv, () => false).dead).toBe(true);
    expect(solve(lv).ok).toBe(true);
  });
  it("crashes into the side of a block but can land on top", () => {
    const lv = lvl(["...#....."]);
    expect(run(lv, () => false).dead).toBe(true);
    expect(solve(lv).ok).toBe(true);
  });
  it("four spikes in a row are impossible without help", () => {
    expect(solve(lvl(["...^^^^...."])).ok).toBe(false);
  });
  it("a three-block wall needs a pad", () => {
    expect(solve(lvl(["...#...", "...#...", "...#..."])).ok).toBe(false);
    expect(solve(lvl(["......#...", "......#...", "P.....#..."])).ok).toBe(true);
  });
  it("holding jumps again on landing", () => {
    const p = run(lvl(["......................"]), () => true, 2);
    expect(p.jumps).toBeGreaterThan(2);
  });
});

describe("portals and rings", () => {
  it("a gravity portal flips you onto the ceiling", () => {
    const lv = lvl(["G.........", "G........."]);
    const p = run(lv, () => false, 2);
    expect(p.grav).toBe(-1);
    expect(p.y).toBeCloseTo(H - 1);
  });
  it("a fly portal lets you rise while holding", () => {
    const lv = lvl(["F.........", "F........."]);
    const p = run(lv, (t) => t > 1.1, 1.6);
    expect(p.mode).toBe("fly");
    expect(p.y).toBeGreaterThan(2);
  });
  it("a ring only works if you tap while touching it", () => {
    const lv = lvl(["...O......", "..........", ".^^^^^^..."]);
    expect(solve(lv).ok).toBe(true);
    // holding the whole time (no fresh tap at the ring) is not enough
    expect(run(lv, () => true).dead).toBe(true);
  });
  it("speed portals change speed", () => {
    const p = run(lvl([">........."]), () => false, 1.5);
    expect(p.speed).toBe(2);
  });
});
