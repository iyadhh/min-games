import { describe, expect, it } from "vitest";
import { circlesTouch, DROP_SHARE, deathPellets, headOnWinner, hitsBody, randomPelletValue } from "./rules";
import { wrapDx, wrapX } from "./arena";
import { Snake, segmentCount, snakeRadius, START_MASS } from "./snake";

const style = { name: "t", color: "#fff", stripe: "#000" };

describe("head to head", () => {
  it("the longer snake wins", () => {
    expect(headOnWinner(50, 20)).toBe("a");
    expect(headOnWinner(20, 50)).toBe("b");
  });
  it("equal snakes both die", () => {
    expect(headOnWinner(30.2, 30.9)).toBe("both");
  });
});

describe("body hits", () => {
  it("a head running into a body is caught", () => {
    const body = Array.from({ length: 20 }, (_, i) => ({ x: i * 5, y: 0 }));
    expect(hitsBody({ x: 50, y: 4 }, 10, body, 10)).toBe(true);
    expect(hitsBody({ x: 50, y: 60 }, 10, body, 10)).toBe(false);
  });
  it("the neck right behind the head does not count", () => {
    const body = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 6, y: 0 }];
    expect(hitsBody({ x: 0, y: 0 }, 10, body, 10)).toBe(false);
  });
});

describe("growth", () => {
  it("eating makes the snake longer and thicker", () => {
    const s = new Snake(1, style, true, START_MASS, 0, 0, 0);
    const len = s.points.length;
    const r = s.radius;
    s.grow(40);
    s.step(() => {});
    expect(s.points.length).toBe(segmentCount(START_MASS + 40));
    expect(s.points.length).toBeGreaterThan(len);
    expect(s.radius).toBeGreaterThan(r);
    expect(snakeRadius(400)).toBeLessThan(30);
  });
  it("boosting costs length and drops pellets", () => {
    const s = new Snake(1, style, true, 50, 0, 0, 0);
    s.boosting = true;
    let dropped = 0;
    for (let i = 0; i < 80; i++) s.step(() => dropped++);
    expect(s.mass).toBeLessThan(50);
    expect(dropped).toBe(10);
  });
});

describe("food", () => {
  it("mostly small dots, some bigger, rarely gold", () => {
    expect(randomPelletValue(0.5).value).toBe(1);
    expect(randomPelletValue(0.2).value).toBe(2);
    expect(randomPelletValue(0.05).value).toBe(5);
    expect(randomPelletValue(0.01)).toEqual({ value: 12, kind: "gold" });
  });
});

describe("death", () => {
  it("remains of a dead snake are worth more than normal dots", () => {
    const pts = Array.from({ length: 40 }, (_, i) => ({ x: i, y: 0 }));
    const pellets = deathPellets(pts, 100, 0);
    expect(pellets.every((p) => p.kind === "remains" && p.value > 2)).toBe(true);
  });
  it("leaves all of the mass as pellets", () => {
    const pts = Array.from({ length: 40 }, (_, i) => ({ x: i, y: 0 }));
    const pellets = deathPellets(pts, 90, 0);
    const total = pellets.reduce((t, p) => t + p.value, 0);
    expect(total).toBeCloseTo(90 * DROP_SHARE);
  });
});

describe("endless sideways", () => {
  it("things on both sides of the seam touch", () => {
    expect(circlesTouch({ x: 2, y: 100 }, 10, { x: 2398, y: 100 }, 10)).toBe(true);
    expect(wrapDx(2398 - 2)).toBe(-4);
    expect(wrapX(-5)).toBe(2395);
  });
});
