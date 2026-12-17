import { describe, expect, it } from "vitest";
import { Joystick } from "./joystick";

describe("invisible joystick", () => {
  it("steers by the drag direction, wherever the finger starts", () => {
    const j = new Joystick();
    j.start(20, 800); // bottom-left corner of the screen
    j.move(80, 800);
    expect(j.angle).toBeCloseTo(0); // right
    j.move(20, 740);
    expect(j.angle).toBeCloseTo(-Math.PI / 2); // up
  });
  it("ignores tiny wobbles", () => {
    const j = new Joystick();
    j.start(100, 100);
    j.move(104, 103);
    expect(j.angle).toBeNull();
    expect(j.strength).toBe(0);
  });
  it("follows the finger past the edge so reversing is instant", () => {
    const j = new Joystick();
    j.start(100, 100);
    j.move(400, 100); // far right: centre is dragged to 340
    expect(j.ax).toBeCloseTo(340);
    expect(j.strength).toBe(1);
    j.move(320, 100); // a small move back already points left
    expect(j.angle).toBeCloseTo(Math.PI);
  });
});
