import { describe, expect, it } from "vitest";
import { addPart, designStats, flightSpec, normaliseDesign, problem, removePart, starterDesign, type Design } from "./design";
import { DESTINATIONS, formatKm, kmAt, runCoins } from "./destinations";
import { Flight, PERFECT_WINDOW, simulate } from "./flight";
import { upgradeCost } from "./parts";
import { newProgress } from "./save";

const L1 = newProgress().levels;
const reach = (d: Design, levels = L1) => simulate(flightSpec(d, levels)).maxP;

describe("building", () => {
  it("the starter rocket can launch", () => {
    const d = starterDesign();
    expect(problem(d, flightSpec(d, L1))).toBeNull();
  });
  it("needs a nose, an engine and a tank on every stage", () => {
    let d = removePart(starterDesign(), { kind: "nose" });
    expect(problem(d, flightSpec(d, L1))).toMatch(/nose/);
    d = addPart(starterDesign(), "decoupler", 0, 2).ok ? (addPart(starterDesign(), "decoupler", 0, 2) as { design: Design }).design : d;
    expect(d.stages).toHaveLength(2);
    expect(problem(d, flightSpec(d, L1))).toMatch(/Stage 2 needs an engine/);
  });
  it("stages are limited by what you unlocked", () => {
    expect(addPart(starterDesign(), "decoupler", 0, 1).ok).toBe(false);
  });
  it("max three tanks per stage", () => {
    let d = starterDesign();
    for (let i = 0; i < 2; i++) d = (addPart(d, "tankS", 0, 1) as { design: Design }).design;
    expect(addPart(d, "tankS", 0, 1).ok).toBe(false);
  });
  it("removing a decoupler removes the stages above it", () => {
    const d: Design = { ...starterDesign(), stages: [{ engine: "spark", tanks: ["tankS"] }, { engine: "spark", tanks: ["tankS"] }, { engine: "spark", tanks: ["tankS"] }] };
    expect(removePart(d, { kind: "decoupler", stage: 0 }).stages).toHaveLength(1);
  });
  it("warns when the rocket is too heavy", () => {
    const d: Design = { ...starterDesign(), stages: [{ engine: "spark", tanks: ["tankS", "tankS", "tankS"] }, { engine: "spark", tanks: ["tankS", "tankS"] }] };
    const spec = flightSpec(d, L1);
    expect(designStats(spec).twr).toBeLessThan(1);
    expect(problem(d, spec)).toMatch(/heavy/);
  });
});

describe("flying", () => {
  it("the starter rocket reaches the sky but not orbit", () => {
    const p = reach(starterDesign());
    expect(p).toBeGreaterThan(0.2);
    expect(p).toBeLessThan(2.6);
  });
  it("upgrades go further", () => {
    const better = { ...L1, spark: 4, tanks: 4, nose: 4 };
    expect(reach(starterDesign(), better)).toBeGreaterThan(reach(starterDesign()));
  });
  it("staging drops weight and goes further than one big stage", () => {
    const one: Design = { ...starterDesign(), fins: true, stages: [{ engine: "thunder", tanks: ["tankM", "tankM", "tankS"] }] };
    const two: Design = { ...starterDesign(), fins: true, stages: [{ engine: "thunder", tanks: ["tankM", "tankM"] }, { engine: "spark", tanks: ["tankS"] }] };
    expect(reach(two)).toBeGreaterThan(reach(one));
  });
  it("staging right when the tank empties is perfect, waiting is late", () => {
    const d: Design = { ...starterDesign(), stages: [{ engine: "spark", tanks: ["tankS"] }, { engine: "spark", tanks: ["tankS"] }] };
    const f = new Flight(flightSpec({ ...d, stages: [{ engine: "thunder", tanks: ["tankS"] }, d.stages[1]] }, L1));
    expect(f.stageNow()).toBe("early");
    const g = new Flight(flightSpec({ ...d, stages: [{ engine: "thunder", tanks: ["tankS"] }, d.stages[1]] }, L1));
    while (g.fuel[0] > 0) g.step(0.1, 0.02);
    expect(g.stageNow()).toBe("perfect");
    const h = new Flight(flightSpec({ ...d, stages: [{ engine: "thunder", tanks: ["tankS"] }, d.stages[1]] }, L1));
    while (h.fuel[0] > 0) h.step(0.1, 0.02);
    h.step(0.1, PERFECT_WINDOW + 0.5);
    expect(h.stageNow()).toBe("late");
  });
  it("burns up near the Sun without a heat shield", () => {
    const f = new Flight(flightSpec(starterDesign(), L1));
    f.h = 100; f.sp = 9.4; f.v = 5000;
    while (!f.done) f.step(1, 0.02);
    expect(f.endReason).toBe("burned");
  });
});

describe("rewards and map", () => {
  it("destinations are in order and distances grow", () => {
    for (let i = 1; i < DESTINATIONS.length; i++) {
      expect(DESTINATIONS[i].p).toBeGreaterThan(DESTINATIONS[i - 1].p);
      expect(kmAt(DESTINATIONS[i].p)).toBeGreaterThan(kmAt(DESTINATIONS[i - 1].p));
    }
  });
  it("pays more for going further, records and first visits", () => {
    expect(runCoins(4, 4, [], 0).total).toBeGreaterThan(runCoins(2, 2, [], 0).total);
    expect(runCoins(4, 3, [], 0).record).toBeGreaterThan(0);
    expect(runCoins(4, 5, [], 0).record).toBe(0);
    expect(runCoins(4, 4, [DESTINATIONS[3]], 0).firsts).toBe(DESTINATIONS[3].bonus);
  });
  it("upgrades get more expensive", () => {
    expect(upgradeCost("spark", 2)).toBeGreaterThan(upgradeCost("spark", 1));
  });
});

describe("new parts", () => {
  const strong = { ...L1, thunder: 3 };
  const base: Design = { ...starterDesign(), fins: true, stages: [{ engine: "thunder", tanks: ["tankM", "tankM"] }, { engine: "spark", tanks: ["tankS"] }] };
  it("the aero nose goes further than the plain nose", () => {
    expect(reach({ ...base, nose: "aeroNose" }, strong)).toBeGreaterThan(reach(base, strong));
  });
  it("solar panels let you coast further in space", () => {
    expect(reach({ ...base, solar: true }, strong)).toBeGreaterThan(reach(base, strong));
  });
  it("an ion drive cannot lift off, but works on a top stage", () => {
    const ionBottom: Design = { ...starterDesign(), stages: [{ engine: "ion", tanks: ["tankS"] }] };
    expect(problem(ionBottom, flightSpec(ionBottom, L1))).toMatch(/Ion/);
    const ionTop: Design = { ...base, stages: [base.stages[0], { engine: "ion", tanks: ["tankS"] }] };
    expect(reach(ionTop, strong)).toBeGreaterThan(reach({ ...base, stages: [base.stages[0]] }, strong));
  });
  it("the titan engine lifts what a spark cannot", () => {
    const heavy = (engine: "spark" | "titan"): Design => ({ ...starterDesign(), stages: [{ engine, tanks: ["tankXL", "tankXL"] }] });
    expect(designStats(flightSpec(heavy("spark"), L1)).twr).toBeLessThan(1);
    expect(designStats(flightSpec(heavy("titan"), L1)).twr).toBeGreaterThan(1.2);
  });
  it("heavy boosters and nose variants replace each other", () => {
    let d = (addPart(starterDesign(), "boosters", 0, 1) as { design: Design }).design;
    d = (addPart(d, "heavyBoosters", 0, 1) as { design: Design }).design;
    expect(d.boosters).toBe("heavyBoosters");
    expect(removePart(d, { kind: "boosters" }).boosters).toBeNull();
  });
  it("the gold scanner pays 25% more", () => {
    expect(runCoins(4, 4, [], 0, 1.25).total).toBe(Math.round(runCoins(4, 4, [], 0).total * 1.25));
  });
  it("old saves (true/false nose and boosters) still load", () => {
    const d = normaliseDesign({ stages: [{ engine: "spark", tanks: ["tankS"] }], nose: true, fins: false, boosters: true, shield: false });
    expect(d.nose).toBe("nose");
    expect(d.boosters).toBe("boosters");
    expect(d.solar).toBe(false);
  });
});

describe("beyond the Sun", () => {
  it("the tour continues past the Sun to the edge of the universe", () => {
    const ids = DESTINATIONS.map((d) => d.id);
    expect(ids.indexOf("uranus")).toBeGreaterThan(ids.indexOf("sun"));
    expect(ids[ids.length - 1]).toBe("edge");
  });
  it("far distances are shown in light-years", () => {
    expect(formatKm(4.1e13)).toBe("4.33 light-years");
    expect(formatKm(2.4e19)).toBe("2.5 million light-years");
    expect(formatKm(4.4e23)).toBe("46.5 billion light-years");
  });
  it("with a heat shield you fly past the Sun instead of burning", () => {
    const shielded = new Flight(flightSpec({ ...starterDesign(), shield: true }, L1));
    shielded.h = 100; shielded.sp = 9.4; shielded.v = 9000;
    while (!shielded.done) shielded.step(1, 0.02);
    expect(shielded.endReason).toBe("stopped");
    expect(shielded.maxP).toBeGreaterThan(10);
  });
});

describe("late-game parts", () => {
  const base: Design = { ...starterDesign(), fins: true, stages: [{ engine: "thunder", tanks: ["tankM", "tankM"] }, { engine: "spark", tanks: ["tankS"] }] };
  const strong = { ...L1, thunder: 3 };
  it("side tanks add fuel to a stage", () => {
    const d = (addPart(base, "sideTanks", 1, 2) as { design: Design }).design;
    expect(d.stages[1].side).toBe(true);
    expect(addPart(d, "sideTanks", 1, 2).ok).toBe(false);
    expect(flightSpec(d, L1).stages[1].fuel).toBeGreaterThan(flightSpec(base, L1).stages[1].fuel);
  });
  it("plasma beats nova on a top stage", () => {
    const top = (engine: "nova" | "plasma"): Design => ({ ...base, stages: [base.stages[0], { engine, tanks: ["tankM"] }] });
    expect(reach(top("plasma"), strong)).toBeGreaterThan(reach(top("nova"), strong));
  });
  it("the warp core fires past Saturn when the fuel runs out", () => {
    const f = new Flight(flightSpec({ ...starterDesign(), warp: true, shield: true }, L1));
    f.fuel[0] = 0; f.h = 100; f.sp = 8.7; f.v = 3000;
    f.step(1, 0.02);
    expect(f.warpedAt).not.toBeNull();
    expect(f.v).toBeGreaterThan(7000);
  });
  it("parachute pays 15% more", () => {
    expect(runCoins(4, 4, [], 0, 1.15).total).toBe(Math.round(runCoins(4, 4, [], 0).total * 1.15));
  });
  it("stages go up to 7", () => {
    let d = starterDesign();
    for (let i = 0; i < 6; i++) d = (addPart(d, "decoupler", 0, 7) as { design: Design }).design;
    expect(d.stages).toHaveLength(7);
    expect(addPart(d, "decoupler", 0, 7).ok).toBe(false);
  });
});
