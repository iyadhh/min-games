export type PartId =
  | "nose" | "aeroNose" | "fins" | "decoupler"
  | "tankS" | "tankM" | "tankL" | "tankXL" | "tankXXL" | "sideTanks"
  | "spark" | "thunder" | "titan" | "nova" | "plasma" | "ion" | "fusion"
  | "boosters" | "heavyBoosters" | "shield" | "solar" | "scanner" | "parachute" | "autopilot" | "warp";
export type Category =
  | "nose" | "tank" | "side" | "engine" | "decoupler" | "fins" | "boosters"
  | "shield" | "solar" | "scanner" | "parachute" | "autopilot" | "warp";
/** Upgrade tracks; all tank sizes share "tanks", both noses share "nose", both booster kinds share "boosters". */
export type UpgradeKey = "nose" | "tanks" | "spark" | "thunder" | "titan" | "nova" | "plasma" | "ion" | "fusion" | "boosters";

export interface PartDef {
  id: PartId;
  name: string;
  short: string;
  category: Category;
  desc: string;
  /** 0 = available from the start. */
  unlockCost: number;
  upgrade: UpgradeKey | null;
}

const P = (id: PartId, name: string, short: string, category: Category, desc: string, unlockCost: number, upgrade: UpgradeKey | null): PartDef =>
  ({ id, name, short, category, desc, unlockCost, upgrade });

export const PARTS: Record<PartId, PartDef> = {
  nose: P("nose", "Nose cone", "Nose", "nose", "Cuts through the air", 0, "nose"),
  tankS: P("tankS", "Small tank", "Small", "tank", "A little fuel, light", 0, "tanks"),
  spark: P("spark", "Spark engine", "Spark", "engine", "Starter engine", 0, "spark"),
  decoupler: P("decoupler", "Decoupler", "Decoupler", "decoupler", "Adds a new stage on top", 0, null),
  fins: P("fins", "Fins", "Fins", "fins", "Less drag at liftoff", 40, null),
  tankM: P("tankM", "Medium tank", "Medium", "tank", "More fuel", 120, "tanks"),
  thunder: P("thunder", "Thunder engine", "Thunder", "engine", "Big thrust, thirsty", 500, "thunder"),
  aeroNose: P("aeroNose", "Aero nose", "Aero", "nose", "Sleek nose: much less air drag", 700, "nose"),
  tankL: P("tankL", "Large tank", "Large", "tank", "Lots of fuel, heavy", 900, "tanks"),
  scanner: P("scanner", "Gold scanner", "Scanner", "scanner", "+25% coins every flight", 1000, null),
  boosters: P("boosters", "Boosters", "Boosters", "boosters", "Side boosters for liftoff, drop by themselves", 1500, "boosters"),
  solar: P("solar", "Solar panels", "Solar", "solar", "Coast further in space", 1800, null),
  tankXL: P("tankXL", "Mega tank", "Mega", "tank", "Huge fuel load, very heavy", 2500, "tanks"),
  nova: P("nova", "Nova engine", "Nova", "engine", "Very efficient in space, weak in air", 3000, "nova"),
  heavyBoosters: P("heavyBoosters", "Heavy boosters", "Heavy", "boosters", "Massive side boosters", 3500, "boosters"),
  titan: P("titan", "Titan engine", "Titan", "engine", "Monster thrust for heavy rockets", 4000, "titan"),
  shield: P("shield", "Heat shield", "Shield", "shield", "Needed to fly past the Sun", 3000, null),
  ion: P("ion", "Ion drive", "Ion", "engine", "Works only in space: tiny push, incredible range", 25000, "ion"),
  parachute: P("parachute", "Parachute", "Chute", "parachute", "Your first stage floats home: +15% coins", 1200, null),
  autopilot: P("autopilot", "Autopilot", "Autopilot", "autopilot", "Stages by itself at the perfect moment", 2200, null),
  sideTanks: P("sideTanks", "Side tanks", "Side", "side", "Strap extra fuel to the sides of a stage", 5000, "tanks"),
  plasma: P("plasma", "Plasma engine", "Plasma", "engine", "Strong and efficient in space", 15000, "plasma"),
  tankXXL: P("tankXXL", "Giga tank", "Giga", "tank", "The biggest tank there is", 20000, "tanks"),
  fusion: P("fusion", "Fusion drive", "Fusion", "engine", "Huge thrust and huge range, anywhere", 150000, "fusion"),
  warp: P("warp", "Warp core", "Warp", "warp", "Past Saturn, when the fuel runs out: WARP!", 250000, null),
};

/** Left column of the hangar: engines and fuel. Right column: structure and gadgets. */
export const LEFT_PARTS: PartId[] = ["spark", "thunder", "titan", "nova", "plasma", "ion", "fusion", "tankS", "tankM", "tankL", "tankXL", "tankXXL", "sideTanks"];
export const RIGHT_PARTS: PartId[] = ["nose", "aeroNose", "decoupler", "fins", "boosters", "heavyBoosters", "parachute", "autopilot", "solar", "scanner", "shield", "warp"];
export const PART_ORDER: PartId[] = [...LEFT_PARTS, ...RIGHT_PARTS];

export const MAX_LEVEL = 5;
const UPGRADE_BASE: Record<UpgradeKey, number> = { nose: 40, tanks: 60, spark: 50, thunder: 250, titan: 700, nova: 800, plasma: 6000, ion: 8000, fusion: 25000, boosters: 600 };
export const UPGRADE_NAME: Record<UpgradeKey, string> = {
  nose: "Nose cones", tanks: "Fuel tanks", spark: "Spark engine", thunder: "Thunder engine", titan: "Titan engine",
  nova: "Nova engine", plasma: "Plasma engine", ion: "Ion drive", fusion: "Fusion drive", boosters: "Boosters",
};
export const UPGRADE_EFFECT: Record<UpgradeKey, string> = {
  nose: "-15% air drag", tanks: "+10% fuel, lighter", spark: "+12% thrust, +6% efficiency",
  thunder: "+12% thrust, +6% efficiency", titan: "+12% thrust, +6% efficiency", nova: "+12% thrust, +6% efficiency",
  plasma: "+12% thrust, +6% efficiency", ion: "+12% thrust, +6% efficiency", fusion: "+12% thrust, +6% efficiency",
  boosters: "+10% fuel and thrust",
};
/** The part shown next to an upgrade track, and the part that must be unlocked first. */
export const UPGRADE_PART: Record<UpgradeKey, PartId> = {
  nose: "nose", tanks: "tankM", spark: "spark", thunder: "thunder", titan: "titan", nova: "nova", plasma: "plasma", ion: "ion",
  fusion: "fusion", boosters: "boosters",
};

/** Cost to go from `level` to `level + 1`. */
export function upgradeCost(key: UpgradeKey, level: number): number {
  return Math.round(UPGRADE_BASE[key] * 2.1 ** (level - 1));
}

/** Extra stages: cost to unlock stage n (index = n). */
export const STAGE_COST = [0, 0, 150, 800, 2500, 6000, 60000, 150000];
export const MAX_STAGES = 7;
export const MAX_TANKS_PER_STAGE = 3;

export interface EngineStats { dry: number; thrust: number; ve: number; vacuum: boolean; spaceOnly: boolean; }
export interface TankStats { dry: number; fuel: number; }

const ENGINES: Record<"spark" | "thunder" | "titan" | "nova" | "plasma" | "ion" | "fusion", EngineStats> = {
  spark: { dry: 1, thrust: 85, ve: 2400, vacuum: false, spaceOnly: false },
  thunder: { dry: 2.6, thrust: 380, ve: 2600, vacuum: false, spaceOnly: false },
  titan: { dry: 5.5, thrust: 1100, ve: 2550, vacuum: false, spaceOnly: false },
  nova: { dry: 1.1, thrust: 75, ve: 3900, vacuum: true, spaceOnly: false },
  plasma: { dry: 1.5, thrust: 180, ve: 6000, vacuum: true, spaceOnly: false },
  ion: { dry: 0.6, thrust: 14, ve: 9500, vacuum: true, spaceOnly: true },
  fusion: { dry: 6, thrust: 700, ve: 7000, vacuum: false, spaceOnly: false },
};
const TANKS: Record<"tankS" | "tankM" | "tankL" | "tankXL" | "tankXXL" | "sideTanks", TankStats> = {
  tankS: { dry: 0.5, fuel: 2.4 },
  tankM: { dry: 0.9, fuel: 7 },
  tankL: { dry: 1.6, fuel: 15 },
  tankXL: { dry: 3, fuel: 32 },
  tankXXL: { dry: 5.5, fuel: 62 },
  /** A pair of slim tanks strapped to a stage. */
  sideTanks: { dry: 1.4, fuel: 12 },
};

export function engineStats(id: PartId, level: number): EngineStats {
  const e = ENGINES[id as keyof typeof ENGINES];
  const l = level - 1;
  return { ...e, thrust: e.thrust * (1 + 0.12 * l), ve: e.ve * (1 + 0.06 * l) };
}

export function tankStats(id: PartId, level: number): TankStats {
  const t = TANKS[id as keyof typeof TANKS];
  const l = level - 1;
  return { dry: t.dry * (1 - 0.05 * l), fuel: t.fuel * (1 + 0.1 * l) };
}

export function noseDrag(id: PartId, level: number): number {
  return (id === "aeroNose" ? 0.25 : 0.6) * 0.85 ** (level - 1);
}

export function boosterStats(id: PartId, level: number): { dry: number; fuel: number; thrust: number; ve: number } {
  const l = level - 1;
  const heavy = id === "heavyBoosters";
  return { dry: heavy ? 3 : 1.2, fuel: (heavy ? 22 : 8) * (1 + 0.1 * l), thrust: (heavy ? 760 : 260) * (1 + 0.1 * l), ve: 2300 };
}

export const MASS: Record<"nose" | "aeroNose" | "fins" | "decoupler" | "shield" | "solar" | "scanner" | "parachute" | "autopilot" | "warp", number> = {
  nose: 0.3, aeroNose: 0.3, fins: 0.2, decoupler: 0.2, shield: 0.8, solar: 0.4, scanner: 0.3, parachute: 0.3, autopilot: 0.1, warp: 1,
};
/** Solar panels slow the coast-down in space to this fraction. */
export const SOLAR_DECAY = 0.6;
export const SCANNER_BONUS = 1.25;
export const PARACHUTE_BONUS = 1.15;
/** Speed the warp core adds (m/s), once, past Saturn when the fuel is gone. */
export const WARP_DV = 4500;
export const WARP_FROM_P = 8.6;
