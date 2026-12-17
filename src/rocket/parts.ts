export type PartId =
  | "nose" | "fins" | "decoupler" | "tankS" | "tankM" | "tankL"
  | "spark" | "thunder" | "nova" | "boosters" | "shield";
export type Category = "nose" | "tank" | "engine" | "decoupler" | "fins" | "boosters" | "shield";
/** Upgrade tracks; all tank sizes share "tanks". */
export type UpgradeKey = "nose" | "tanks" | "spark" | "thunder" | "nova" | "boosters";

export interface PartDef {
  id: PartId;
  name: string;
  category: Category;
  desc: string;
  /** 0 = available from the start. */
  unlockCost: number;
  upgrade: UpgradeKey | null;
}

export const PARTS: Record<PartId, PartDef> = {
  nose: { id: "nose", name: "Nose cone", category: "nose", desc: "Cuts through the air", unlockCost: 0, upgrade: "nose" },
  tankS: { id: "tankS", name: "Small tank", category: "tank", desc: "A little fuel, light", unlockCost: 0, upgrade: "tanks" },
  spark: { id: "spark", name: "Spark engine", category: "engine", desc: "Starter engine", unlockCost: 0, upgrade: "spark" },
  decoupler: { id: "decoupler", name: "Decoupler", category: "decoupler", desc: "Adds a new stage on top", unlockCost: 0, upgrade: null },
  fins: { id: "fins", name: "Fins", category: "fins", desc: "Less drag at liftoff", unlockCost: 40, upgrade: null },
  tankM: { id: "tankM", name: "Medium tank", category: "tank", desc: "More fuel", unlockCost: 120, upgrade: "tanks" },
  thunder: { id: "thunder", name: "Thunder engine", category: "engine", desc: "Huge thrust, thirsty", unlockCost: 500, upgrade: "thunder" },
  tankL: { id: "tankL", name: "Large tank", category: "tank", desc: "Lots of fuel, heavy", unlockCost: 900, upgrade: "tanks" },
  boosters: { id: "boosters", name: "Boosters", category: "boosters", desc: "Side boosters for liftoff, drop by themselves", unlockCost: 1500, upgrade: "boosters" },
  nova: { id: "nova", name: "Nova engine", category: "engine", desc: "Very efficient in space, weak in air", unlockCost: 3000, upgrade: "nova" },
  shield: { id: "shield", name: "Heat shield", category: "shield", desc: "Needed to reach the Sun", unlockCost: 6000, upgrade: null },
};

export const PART_ORDER: PartId[] = ["nose", "tankS", "tankM", "tankL", "spark", "thunder", "nova", "decoupler", "fins", "boosters", "shield"];

export const MAX_LEVEL = 5;
const UPGRADE_BASE: Record<UpgradeKey, number> = { nose: 40, tanks: 60, spark: 50, thunder: 250, nova: 800, boosters: 600 };
export const UPGRADE_NAME: Record<UpgradeKey, string> = {
  nose: "Nose cone", tanks: "Fuel tanks", spark: "Spark engine", thunder: "Thunder engine", nova: "Nova engine", boosters: "Boosters",
};
export const UPGRADE_EFFECT: Record<UpgradeKey, string> = {
  nose: "-15% air drag", tanks: "+10% fuel, lighter", spark: "+12% thrust, +6% efficiency",
  thunder: "+12% thrust, +6% efficiency", nova: "+12% thrust, +6% efficiency", boosters: "+10% fuel and thrust",
};

/** Cost to go from `level` to `level + 1`. */
export function upgradeCost(key: UpgradeKey, level: number): number {
  return Math.round(UPGRADE_BASE[key] * 2.1 ** (level - 1));
}

/** Extra stages: cost to unlock stage n (index = n). */
export const STAGE_COST = [0, 0, 150, 800, 2500, 6000];
export const MAX_STAGES = 5;
export const MAX_TANKS_PER_STAGE = 3;

export interface EngineStats { dry: number; thrust: number; ve: number; vacuum: boolean; }
export interface TankStats { dry: number; fuel: number; }

const ENGINES: Record<"spark" | "thunder" | "nova", EngineStats> = {
  spark: { dry: 1, thrust: 85, ve: 2400, vacuum: false },
  thunder: { dry: 2.6, thrust: 380, ve: 2600, vacuum: false },
  nova: { dry: 1.1, thrust: 75, ve: 3900, vacuum: true },
};
const TANKS: Record<"tankS" | "tankM" | "tankL", TankStats> = {
  tankS: { dry: 0.5, fuel: 2.4 },
  tankM: { dry: 0.9, fuel: 7 },
  tankL: { dry: 1.6, fuel: 15 },
};

export function engineStats(id: PartId, level: number): EngineStats {
  const e = ENGINES[id as keyof typeof ENGINES];
  const l = level - 1;
  return { dry: e.dry, thrust: e.thrust * (1 + 0.12 * l), ve: e.ve * (1 + 0.06 * l), vacuum: e.vacuum };
}

export function tankStats(id: PartId, level: number): TankStats {
  const t = TANKS[id as keyof typeof TANKS];
  const l = level - 1;
  return { dry: t.dry * (1 - 0.05 * l), fuel: t.fuel * (1 + 0.1 * l) };
}

export function noseDrag(level: number): number {
  return 0.6 * 0.85 ** (level - 1);
}

export function boosterStats(level: number): { dry: number; fuel: number; thrust: number; ve: number } {
  const l = level - 1;
  return { dry: 1.2, fuel: 8 * (1 + 0.1 * l), thrust: 260 * (1 + 0.1 * l), ve: 2300 };
}

export const MASS = { nose: 0.3, fins: 0.2, decoupler: 0.2, shield: 0.8 };
