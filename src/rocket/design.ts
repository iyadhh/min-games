import { boosterStats, engineStats, MASS, MAX_TANKS_PER_STAGE, noseDrag, PARTS, tankStats, type PartId, type UpgradeKey } from "./parts";

/** `side` = a pair of side tanks strapped to this stage. */
export interface Stage { engine: PartId | null; tanks: PartId[]; side?: boolean; }
/** stages[0] is the bottom stage, which fires first. */
export interface Design {
  stages: Stage[];
  nose: PartId | null;
  fins: boolean;
  boosters: PartId | null;
  shield: boolean;
  solar: boolean;
  scanner: boolean;
  parachute: boolean;
  autopilot: boolean;
  warp: boolean;
}

export type Levels = Record<UpgradeKey, number>;
/** Gadgets that are simply on or off. */
export type Toggle = "fins" | "shield" | "solar" | "scanner" | "parachute" | "autopilot" | "warp";

export function starterDesign(): Design {
  return { stages: [{ engine: "spark", tanks: ["tankS"] }], nose: "nose", fins: false, boosters: null, shield: false, solar: false, scanner: false, parachute: false, autopilot: false, warp: false };
}

/** A design with nothing but the given parts (used for dropped stages). */
export function bareDesign(over: Partial<Design>): Design {
  return { ...starterDesign(), stages: [], nose: null, ...over };
}

export function cloneDesign(d: Design): Design {
  return { ...d, stages: d.stages.map((s) => ({ engine: s.engine, tanks: [...s.tanks], side: !!s.side })) };
}

/** Upgrades older saves (when nose and boosters were true/false). */
export function normaliseDesign(raw: unknown): Design {
  const d = { ...starterDesign(), ...(raw as Partial<Design> & Record<string, unknown>) };
  const r = raw as Record<string, unknown> | null;
  if (r && typeof r.nose === "boolean") d.nose = r.nose ? "nose" : null;
  if (r && typeof r.boosters === "boolean") d.boosters = r.boosters ? "boosters" : null;
  d.stages = Array.isArray(d.stages) && d.stages.length ? d.stages : starterDesign().stages;
  return d;
}

export interface StageSpec { dry: number; fuel: number; thrust: number; ve: number; vacuum: boolean; spaceOnly: boolean; }
export interface FlightSpec {
  stages: StageSpec[];
  /** Mass that never drops: nose, shield, gadgets. */
  top: number;
  boosters: { dry: number; fuel: number; thrust: number; ve: number } | null;
  dragArea: number;
  shield: boolean;
  solar: boolean;
  scanner: boolean;
  parachute: boolean;
  autopilot: boolean;
  warp: boolean;
}

const NO_ENGINE = { dry: 0, thrust: 0, ve: 1, vacuum: false, spaceOnly: false };

export function flightSpec(d: Design, levels: Levels): FlightSpec {
  const stages = d.stages.map((s, i) => {
    const e = s.engine ? engineStats(s.engine, levels[PARTS[s.engine].upgrade!]) : NO_ENGINE;
    let dry = e.dry + (i < d.stages.length - 1 ? MASS.decoupler : 0);
    let fuel = 0;
    for (const t of s.tanks) {
      const ts = tankStats(t, levels.tanks);
      dry += ts.dry;
      fuel += ts.fuel;
    }
    if (s.side) {
      const ts = tankStats("sideTanks", levels.tanks);
      dry += ts.dry;
      fuel += ts.fuel;
    }
    if (i === 0 && d.fins) dry += MASS.fins;
    if (i === 0 && d.parachute) dry += MASS.parachute;
    return { dry, fuel, thrust: e.thrust, ve: e.ve, vacuum: e.vacuum, spaceOnly: e.spaceOnly };
  });
  let dragArea = d.nose ? noseDrag(d.nose, levels.nose) : 2;
  if (d.fins) dragArea *= 0.8;
  if (d.boosters) dragArea += d.boosters === "heavyBoosters" ? 0.4 : 0.25;
  if (d.solar) dragArea += 0.05;
  if (d.stages[0]?.side) dragArea += 0.1;
  const top = (d.nose ? MASS[d.nose as "nose" | "aeroNose"] : 0) + (d.shield ? MASS.shield : 0) + (d.solar ? MASS.solar : 0) + (d.scanner ? MASS.scanner : 0) + (d.autopilot ? MASS.autopilot : 0) + (d.warp ? MASS.warp : 0);
  return {
    stages,
    top,
    boosters: d.boosters ? boosterStats(d.boosters, levels.boosters) : null,
    dragArea,
    shield: d.shield,
    solar: d.solar,
    scanner: d.scanner,
    parachute: d.parachute,
    autopilot: d.autopilot,
    warp: d.warp,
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
  const liftFactor = !s0 ? 0 : s0.spaceOnly ? 0 : s0.vacuum ? 0.5 : 1;
  const thrust = (s0?.thrust ?? 0) * liftFactor + (b?.thrust ?? 0);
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
  if (spec.stages[0].spaceOnly && !spec.boosters) return "Ion drives only work in space: use them on a top stage";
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
      if (n.stages.length >= maxStages) return { ok: false, reason: maxStages === 1 ? "Unlock Stage 2 in Upgrades" : `Unlock Stage ${maxStages + 1} in Upgrades` };
      n.stages.push({ engine: null, tanks: [] });
      break;
    case "nose": n.nose = part; break;
    case "boosters": n.boosters = part; break;
    case "fins": n.fins = true; break;
    case "shield": n.shield = true; break;
    case "side":
      if (st.side) return { ok: false, reason: "This stage already has side tanks" };
      st.side = true;
      break;
    case "solar": case "scanner": case "parachute": case "autopilot": case "warp":
      n[PARTS[part].category as Toggle] = true;
      break;
  }
  return { ok: true, design: n };
}

/** A part on the rocket that can be dragged off; `index` is a tank index within the stage. */
export type Placed =
  | { kind: "tank"; stage: number; index: number }
  | { kind: "engine"; stage: number }
  | { kind: "decoupler"; stage: number }
  | { kind: "side"; stage: number }
  | { kind: "nose" | "boosters" }
  | { kind: Toggle };

export function placedPart(d: Design, p: Placed): PartId {
  switch (p.kind) {
    case "tank": return d.stages[p.stage].tanks[p.index];
    case "engine": return d.stages[p.stage].engine!;
    case "decoupler": return "decoupler";
    case "side": return "sideTanks";
    case "nose": return d.nose!;
    case "boosters": return d.boosters!;
    default: return p.kind;
  }
}

export function removePart(d: Design, p: Placed): Design {
  const n = cloneDesign(d);
  switch (p.kind) {
    case "tank": n.stages[p.stage].tanks.splice(p.index, 1); break;
    case "engine": n.stages[p.stage].engine = null; break;
    case "side": n.stages[p.stage].side = false; break;
    // Removing a decoupler removes every stage above it.
    case "decoupler": n.stages.length = p.stage + 1; break;
    case "nose": n.nose = null; break;
    case "boosters": n.boosters = null; break;
    default: n[p.kind] = false;
  }
  return n;
}
