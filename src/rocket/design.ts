import { boosterStats, engineStats, MASS, MAX_TANKS_PER_STAGE, noseDrag, PARTS, tankStats, type PartId, type UpgradeKey } from "./parts";

export interface Stage { engine: PartId | null; tanks: PartId[]; }
/** stages[0] is the bottom stage, which fires first. */
export interface Design { stages: Stage[]; nose: boolean; fins: boolean; boosters: boolean; shield: boolean; }

export type Levels = Record<UpgradeKey, number>;

export function starterDesign(): Design {
  return { stages: [{ engine: "spark", tanks: ["tankS"] }], nose: true, fins: false, boosters: false, shield: false };
}

export function cloneDesign(d: Design): Design {
  return { ...d, stages: d.stages.map((s) => ({ engine: s.engine, tanks: [...s.tanks] })) };
}

export interface StageSpec { dry: number; fuel: number; thrust: number; ve: number; vacuum: boolean; }
export interface FlightSpec {
  stages: StageSpec[];
  /** Mass that never drops: nose, shield, fins. */
  top: number;
  boosters: { dry: number; fuel: number; thrust: number; ve: number } | null;
  dragArea: number;
  shield: boolean;
}

export function flightSpec(d: Design, levels: Levels): FlightSpec {
  const stages = d.stages.map((s, i) => {
    const e = s.engine ? engineStats(s.engine, levels[PARTS[s.engine].upgrade!]) : { dry: 0, thrust: 0, ve: 1, vacuum: false };
    let dry = e.dry + (i < d.stages.length - 1 ? MASS.decoupler : 0);
    let fuel = 0;
    for (const t of s.tanks) {
      const ts = tankStats(t, levels.tanks);
      dry += ts.dry;
      fuel += ts.fuel;
    }
    if (i === 0 && d.fins) dry += MASS.fins;
    return { dry, fuel, thrust: e.thrust, ve: e.ve, vacuum: e.vacuum };
  });
  let dragArea = d.nose ? noseDrag(levels.nose) : 2;
  if (d.fins) dragArea *= 0.8;
  if (d.boosters) dragArea += 0.25;
  return {
    stages,
    top: (d.nose ? MASS.nose : 0) + (d.shield ? MASS.shield : 0),
    boosters: d.boosters ? boosterStats(levels.boosters) : null,
    dragArea,
    shield: d.shield,
  };
}

export interface DesignStats { mass: number; thrust: number; twr: number; dv: number; }

/** Launch mass, liftoff thrust, thrust-to-weight and total delta-v (ideal, no losses). */
export function designStats(spec: FlightSpec): DesignStats {
  const wet = (s: StageSpec) => s.dry + s.fuel;
  let mass = spec.top + spec.stages.reduce((t, s) => t + wet(s), 0);
  const b = spec.boosters;
  const launchMass = mass + (b ? b.dry + b.fuel : 0);
  const s0 = spec.stages[0];
  const thrust = (s0?.thrust ?? 0) * (s0?.vacuum ? 0.5 : 1) + (b?.thrust ?? 0);
  let dv = 0;
  for (const s of spec.stages) {
    if (s.thrust > 0) dv += s.ve * Math.log(mass / (mass - s.fuel));
    mass -= wet(s);
  }
  return { mass: launchMass, thrust, twr: thrust / (launchMass * 9.81), dv: Math.round(dv) };
}

/** Why this rocket cannot launch, or null when it can. */
export function problem(d: Design, spec: FlightSpec): string | null {
  if (!d.nose) return "Add a nose cone on top";
  for (let i = 0; i < d.stages.length; i++) {
    const s = d.stages[i];
    const name = d.stages.length > 1 ? `Stage ${i + 1}` : "Your rocket";
    if (!s.engine) return `${name} needs an engine`;
    if (s.tanks.length === 0) return `${name} needs a fuel tank`;
  }
  if (designStats(spec).twr < 1.05) return "Too heavy to lift off: add a stronger engine or fewer tanks";
  return null;
}

export type DropResult = { ok: true; design: Design } | { ok: false; reason: string };

/** Puts a part on the rocket. `stage` is the stage it was dropped on (tanks and engines). */
export function addPart(d: Design, part: PartId, stage: number, maxStages: number): DropResult {
  const n = cloneDesign(d);
  const st = n.stages[Math.max(0, Math.min(stage, n.stages.length - 1))];
  switch (PARTS[part].category) {
    case "tank":
      if (st.tanks.length >= MAX_TANKS_PER_STAGE) return { ok: false, reason: `Max ${MAX_TANKS_PER_STAGE} tanks per stage` };
      st.tanks.push(part);
      break;
    case "engine":
      st.engine = part;
      break;
    case "decoupler":
      if (n.stages.length >= maxStages) return { ok: false, reason: maxStages === 1 ? "Unlock stage 2 in Upgrades" : `Unlock stage ${maxStages + 1} in Upgrades` };
      n.stages.push({ engine: null, tanks: [] });
      break;
    case "nose": n.nose = true; break;
    case "fins": n.fins = true; break;
    case "boosters": n.boosters = true; break;
    case "shield": n.shield = true; break;
  }
  return { ok: true, design: n };
}

/** What can be removed from the rocket; `index` is a tank index within the stage. */
export type Placed =
  | { kind: "tank"; stage: number; index: number }
  | { kind: "engine"; stage: number }
  | { kind: "decoupler"; stage: number }
  | { kind: "nose" | "fins" | "boosters" | "shield" };

export function placedPart(d: Design, p: Placed): PartId {
  switch (p.kind) {
    case "tank": return d.stages[p.stage].tanks[p.index];
    case "engine": return d.stages[p.stage].engine!;
    case "decoupler": return "decoupler";
    default: return p.kind;
  }
}

export function removePart(d: Design, p: Placed): Design {
  const n = cloneDesign(d);
  switch (p.kind) {
    case "tank": n.stages[p.stage].tanks.splice(p.index, 1); break;
    case "engine": n.stages[p.stage].engine = null; break;
    // Removing a decoupler removes every stage above it.
    case "decoupler": n.stages.length = p.stage + 1; break;
    default: n[p.kind] = false;
  }
  return n;
}
