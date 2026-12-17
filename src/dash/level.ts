/** Rows in every level (row 0 sits on the floor; the ceiling is at y = H). */
export const H = 9;

export const EMPTY = 0;
export const BLOCK = 1;
export const SPIKE_UP = 2;
export const SPIKE_DOWN = 3;
export const SPIKE_SMALL = 4;

export type ObjKind = "pad" | "ring" | "gravity" | "normal" | "fly" | "cube" | "slow" | "mid" | "fast";

export interface Obj { id: number; kind: ObjKind; x: number; y: number; }

export interface Level {
  id: string;
  name: string;
  bpm: number;
  hue: number;
  w: number;
  tiles: Uint8Array;
  objs: Obj[];
  /** Object ids by column, for quick lookups. */
  byCol: number[][];
}

const TILE: Record<string, number> = { "#": BLOCK, "^": SPIKE_UP, v: SPIKE_DOWN, ",": SPIKE_SMALL };
const OBJ: Record<string, ObjKind> = { P: "pad", O: "ring", G: "gravity", N: "normal", F: "fly", C: "cube", "<": "slow", "=": "mid", ">": "fast" };

/** Builds a level from H text rows (top row first). */
export function parseLevel(rows: string[], meta: { id: string; name: string; bpm: number; hue: number }): Level {
  if (rows.length !== H) throw new Error(`level ${meta.id} needs ${H} rows, has ${rows.length}`);
  const w = Math.max(...rows.map((r) => r.length));
  const tiles = new Uint8Array(w * H);
  const objs: Obj[] = [];
  const byCol: number[][] = Array.from({ length: w }, () => []);
  rows.forEach((row, i) => {
    const y = H - 1 - i;
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (TILE[c]) tiles[y * w + x] = TILE[c];
      else if (OBJ[c]) {
        const o = { id: objs.length, kind: OBJ[c], x, y };
        objs.push(o);
        byCol[x].push(o.id);
      } else if (c !== ".") throw new Error(`level ${meta.id}: unknown "${c}" at ${x},${y}`);
    }
  });
  return { ...meta, w, tiles, objs, byCol };
}

export function tileAt(lv: Level, x: number, y: number): number {
  if (x < 0 || x >= lv.w || y < 0 || y >= H) return EMPTY;
  return lv.tiles[y * lv.w + x];
}
