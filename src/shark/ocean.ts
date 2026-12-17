export const OCEAN = { w: 2400, h: 5000 };

export type Zone = "surface" | "middle" | "deep";
export const ZONE_MULT: Record<Zone, number> = { surface: 1, middle: 1.5, deep: 2.5 };
export const ZONE_LABEL: Record<Zone, string> = { surface: "Sunny shallows", middle: "Open blue", deep: "The deep" };

export function zoneAt(y: number): Zone {
  return y < 1200 ? "surface" : y < 3000 ? "middle" : "deep";
}

export function depthMeters(y: number): number {
  return Math.max(0, Math.round(y / 5));
}

const STOPS: [number, [number, number, number]][] = [
  [0, [92, 214, 232]],
  [1200, [30, 136, 181]],
  [3000, [11, 58, 102]],
  [5000, [3, 14, 36]],
];

/** Water colour at a depth. */
export function waterColor(y: number): string {
  if (y <= STOPS[0][0]) return rgb(STOPS[0][1]);
  for (let i = 1; i < STOPS.length; i++) {
    const [y1, c1] = STOPS[i];
    const [y0, c0] = STOPS[i - 1];
    if (y <= y1) {
      const t = (y - y0) / (y1 - y0);
      return rgb([0, 1, 2].map((k) => c0[k] + (c1[k] - c0[k]) * t) as [number, number, number]);
    }
  }
  return rgb(STOPS[STOPS.length - 1][1]);
}

function rgb(c: [number, number, number]): string {
  return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
}
