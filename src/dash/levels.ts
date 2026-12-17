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
  {
    id: "bounce", name: "Bounce Factory", stars: 3, bpm: 132, hue: 30,
    chunks: ["spike", "pad-spikes", "small-run", "ring-pit", "pad-chain", "blocks2", "pad-wall", "rings", "spike3-pad", "gaps", "ring-climb",
      "pad-chain", "step-up", "rings", "pad-ring", "double", "pad-spikes", "ring-climb", "block-spike", "pad-chain", "tower"],
  },
  {
    id: "upside", name: "Upside Town", stars: 3, bpm: 136, hue: 262,
    chunks: ["spike2", "flip", "gaps", "flip-double", "block-top-spikes", "flip", "down-stairs", "flip-ring", "double", "flip-blocks", "platforms",
      "flip-double", "stairs-spikes", "flip-ring", "pad-chain", "flip-blocks", "tower"],
  },
  {
    id: "turbo", name: "Turbo Lane", stars: 3, bpm: 150, hue: 170,
    chunks: ["small-run", "fast", "fast-blocks", "spike2", "fast", "block-top-spikes", "fast-blocks", "pad-spikes", "fast", "down-stairs",
      "fast-blocks", "ledge", "fast", "rings", "fast-blocks", "gaps", "fast-blocks"],
  },
  {
    id: "crystal", name: "Crystal Caves", stars: 4, bpm: 140, hue: 190,
    chunks: ["tight-blocks", "gaps", "block-top-spikes", "down-stairs", "tight-blocks", "ring-climb", "platforms", "stairs-spikes", "gaps",
      "tight-blocks", "pad-ring", "block-spike", "tight-blocks", "ring-climb", "down-stairs", "tight-blocks", "tower"],
  },
  {
    id: "storm", name: "Storm Flyer", stars: 4, bpm: 145, hue: 220,
    chunks: ["spike2", "fly", "ring-pit", "fly-zigzag", "gaps", "fly-tunnel", "pad-ring", "fly-zigzag", "tight-blocks", "fly", "ring-climb",
      "fly-tunnel", "fly-zigzag", "ledge"],
  },
  {
    id: "mirror", name: "Mirror Maze", stars: 5, bpm: 155, hue: 330,
    chunks: ["flip-double", "fly-zigzag", "flip-ring", "tight-blocks", "flip-blocks", "fly-tunnel", "ring-climb", "flip-double", "fast-blocks",
      "fly-zigzag", "pad-ring", "flip-ring", "tight-blocks", "fly-tunnel", "flip-double"],
  },
  {
    id: "final", name: "Final Pulse", stars: 5, bpm: 165, hue: 0,
    chunks: ["fast-blocks", "flip-double", "fly-zigzag", "tight-blocks", "ring-climb", "fast", "flip-ring", "fly-tunnel", "pad-ring", "gaps",
      "flip-blocks", "fly-zigzag", "tight-blocks", "fast-blocks", "flip-double", "fly-tunnel", "ring-climb", "pad-chain", "tower"],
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
