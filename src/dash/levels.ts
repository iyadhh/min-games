import { CHUNKS, join } from "./chunks";
import { parseLevel, type Level } from "./level";

export interface LevelInfo { id: string; name: string; stars: number; bpm: number; hue: number; chunks: string[]; }

export const LEVELS: LevelInfo[] = [
  {
    id: "neon", name: "Neon Steps", stars: 1, bpm: 128, hue: 205,
    chunks: ["run", "spike", "run", "spike", "block", "spike2", "small", "step-up", "spike", "blocks2", "double", "ledge", "block-spike",
      "tower", "spike2", "slow", "spike", "step-up", "double", "ledge", "spike2", "blocks2", "tower", "block-spike", "double", "spike2"],
  },
  {
    id: "garden", name: "Gravity Garden", stars: 2, bpm: 138, hue: 140,
    chunks: ["spike", "pad-spikes", "spike2", "ring-pit", "block", "flip", "step-up", "pad-wall", "rings", "double", "platforms", "flip",
      "spike3-pad", "ledge", "ring-pit", "stairs-spikes", "fast", "flip", "spike2", "pad-spikes", "rings", "platforms", "block-spike", "tower"],
  },
  {
    id: "sky", name: "Sky Circuit", stars: 3, bpm: 150, hue: 305,
    chunks: ["spike2", "fly", "block-spike", "ring-pit", "fast", "flip-blocks", "stairs-spikes", "fly-tunnel", "pad-wall", "rings", "platforms",
      "flip", "fly", "spike3-pad", "double", "flip-blocks", "fly-tunnel", "ledge", "rings", "tower"],
  },
];

export function buildLevel(info: LevelInfo): Level {
  return parseLevel(join(info.chunks), info);
}

/** A long random level that slowly gets harder (Endless mode). */
export function endlessLevel(seed: number, length = 120): Level {
  let s = seed || 1;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const names: string[] = [];
  for (let i = 0; i < length; i++) {
    const max = i < 12 ? 1 : i < 40 ? 2 : 3;
    const pool = Object.values(CHUNKS).filter((c) => c.level <= max && c.name !== "run");
    names.push(pool[Math.floor(rand() * pool.length)].name, "run");
  }
  return parseLevel(join(names), { id: "endless", name: "Endless", bpm: 140, hue: 30 });
}
