import { describe, expect, it } from "vitest";
import { solve } from "./bot";
import { CHUNKS, join } from "./chunks";
import { parseLevel } from "./level";

describe("every chunk can be beaten on its own", () => {
  for (const name of Object.keys(CHUNKS)) {
    it(name, () => {
      const lv = parseLevel(join([name]), { id: name, name, bpm: 120, hue: 0 });
      const r = solve(lv);
      expect(r.ok, `${name}: got to x=${r.furthest.toFixed(1)} of ${lv.w}`).toBe(true);
    });
  }
});
