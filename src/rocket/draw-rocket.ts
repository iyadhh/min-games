import type { Design, Placed } from "./design";
import type { PartId } from "./parts";
import { drawPart } from "./draw-parts";

export const CORE_W = 40;
const H: Partial<Record<PartId, number>> = {
  spark: 22, thunder: 26, titan: 32, nova: 24, plasma: 26, ion: 20, fusion: 34,
  tankS: 24, tankM: 38, tankL: 56, tankXL: 78, tankXXL: 104,
  decoupler: 8, nose: 36, aeroNose: 52, shield: 9,
};
export const STAGE_COLORS = ["#e63946", "#3a86ff", "#2a9d8f", "#f4a261", "#9b5de5"];

export interface Block { placed: Placed; part: PartId; stage: number; x: number; y: number; w: number; h: number; }
export interface Layout { blocks: Block[]; top: number; stageSpans: { stage: number; top: number; bottom: number }[]; }

/** Stable id for a placed part (used for the "pop" animation after a drop). */
export function placedKey(p: Placed): string {
  return "stage" in p ? `${p.kind}:${p.stage}:${"index" in p ? p.index : ""}` : p.kind;
}

/** Stacks the rocket from `from` stage upward. y = 0 is the bottom of the engine; up is negative. */
export function layout(d: Design, from = 0): Layout {
  const blocks: Block[] = [];
  const spans: Layout["stageSpans"] = [];
  let y = 0;
  for (let i = from; i < d.stages.length; i++) {
    const s = d.stages[i];
    const bottom = y;
    if (s.engine) {
      const eh = H[s.engine]!;
      const ew = s.engine === "titan" || s.engine === "fusion" ? CORE_W + 10 : CORE_W;
      blocks.push({ placed: { kind: "engine", stage: i }, part: s.engine, stage: i, x: -ew / 2, y: y - eh, w: ew, h: eh });
      y -= eh;
    } else y -= 12;
    s.tanks.forEach((t, k) => {
      const th = H[t]!;
      blocks.push({ placed: { kind: "tank", stage: i, index: k }, part: t, stage: i, x: -CORE_W / 2, y: y - th, w: CORE_W, h: th });
      y -= th;
    });
    if (s.tanks.length === 0) y -= 20;
    if (s.side) {
      const tankBottom = bottom - (s.engine ? H[s.engine]! : 12);
      blocks.push({ placed: { kind: "side", stage: i }, part: "sideTanks", stage: i, x: -CORE_W / 2 - 9, y: y + 4, w: CORE_W + 18, h: tankBottom - y - 4 });
    }
    spans.push({ stage: i, top: y, bottom });
    if (i < d.stages.length - 1) {
      blocks.push({ placed: { kind: "decoupler", stage: i }, part: "decoupler", stage: i, x: -CORE_W / 2 - 2, y: y - H.decoupler!, w: CORE_W + 4, h: H.decoupler! });
      y -= H.decoupler!;
    }
  }
  const topSpan = spans[spans.length - 1];
  if (d.solar && topSpan) blocks.push({ placed: { kind: "solar" }, part: "solar", stage: -1, x: -CORE_W / 2 - 34, y: topSpan.top + 6, w: CORE_W + 68, h: 22 });
  if (d.shield) {
    blocks.push({ placed: { kind: "shield" }, part: "shield", stage: -1, x: -CORE_W / 2 - 3, y: y - H.shield!, w: CORE_W + 6, h: H.shield! });
    y -= H.shield!;
  }
  if (d.nose) {
    const nh = H[d.nose]!;
    blocks.push({ placed: { kind: "nose" }, part: d.nose, stage: -1, x: -CORE_W / 2, y: y - nh, w: CORE_W, h: nh });
    y -= nh;
  }
  if (d.autopilot && topSpan) blocks.push({ placed: { kind: "autopilot" }, part: "autopilot", stage: -1, x: -CORE_W / 2 - 12, y: topSpan.top - 6, w: 12, h: 18 });
  if (d.warp && topSpan) blocks.push({ placed: { kind: "warp" }, part: "warp", stage: -1, x: -CORE_W / 2 - 5, y: (topSpan.top + topSpan.bottom) / 2 - 5, w: CORE_W + 10, h: 10 });
  if (d.scanner && topSpan) blocks.push({ placed: { kind: "scanner" }, part: "scanner", stage: -1, x: CORE_W / 2 - 4, y: topSpan.top - 2, w: 20, h: 20 });
  if (from === 0 && d.stages.length) {
    const s0 = spans[0];
    if (d.parachute) blocks.push({ placed: { kind: "parachute" }, part: "parachute", stage: 0, x: -CORE_W / 2 - 11, y: s0.top + (s0.bottom - s0.top) * 0.35, w: 11, h: 16 });
    if (d.fins) blocks.push({ placed: { kind: "fins" }, part: "fins", stage: 0, x: -CORE_W / 2 - 16, y: -30, w: CORE_W + 32, h: 30 });
    if (d.boosters) {
      const bw = d.boosters === "heavyBoosters" ? 20 : 14;
      const gap = d.stages[0].side ? 14 : 8;
      blocks.push({ placed: { kind: "boosters" }, part: d.boosters, stage: 0, x: -CORE_W / 2 - bw - gap, y: s0.top + 10, w: CORE_W + (bw + gap) * 2, h: -s0.top - 10 });
    }
  }
  return { blocks, top: y, stageSpans: spans };
}

export interface DrawOpts {
  from?: number;
  boosters?: boolean;
  /** 0..1 main engine flame, and booster flame. */
  flame?: number;
  boosterFlame?: number;
  /** Solar panels folded (0) or open (1). */
  solarOpen?: number;
  /** Placed-part key to "pop" (scale bounce), with its 0..1 progress. */
  pop?: { key: string; t: number } | null;
  t?: number;
}

const BEHIND = new Set<PartId>(["fins", "boosters", "heavyBoosters", "solar", "sideTanks"]);

/** Draws the rocket with its base centred at (cx, baseY), `scale` px per unit. */
export function drawRocket(ctx: CanvasRenderingContext2D, d: Design, cx: number, baseY: number, scale: number, o: DrawOpts = {}): Layout {
  const lay = layout(d, o.from ?? 0);
  const t = o.t ?? 0;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  const engine = d.stages[o.from ?? 0]?.engine;
  if (o.flame) {
    const blue = engine === "ion" || engine === "nova" || engine === "plasma" || engine === "fusion";
    const wide = engine === "titan" || engine === "fusion" ? 1.3 : engine === "ion" ? 0.5 : 1;
    flame(ctx, 0, 0, CORE_W * 0.55 * wide, (engine === "ion" ? 20 : 30) + 55 * o.flame * wide, t, blue);
  }
  const booster = lay.blocks.find((b) => b.part === "boosters" || b.part === "heavyBoosters");
  if (booster && o.boosterFlame && o.boosters !== false) {
    const bw = booster.part === "heavyBoosters" ? 20 : 14;
    for (const bx of [booster.x + bw / 2, booster.x + booster.w - bw / 2]) flame(ctx, bx, booster.y + booster.h + 6, bw * 0.9, 30 + 35 * o.boosterFlame, t + bx, false);
  }
  const order = [...lay.blocks].sort((a, b) => Number(BEHIND.has(b.part)) - Number(BEHIND.has(a.part)));
  for (const b of order) {
    if ((b.part === "boosters" || b.part === "heavyBoosters") && o.boosters === false) continue;
    const popping = o.pop && placedKey(b.placed) === o.pop.key ? 1 + 0.25 * Math.sin(Math.PI * o.pop.t) : 1;
    ctx.save();
    if (popping !== 1) {
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
      ctx.scale(popping, popping);
      ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    }
    drawPart(ctx, b.part, b.x, b.y, b.w, b.h, b.stage, b.part === "solar" ? o.solarOpen ?? 1 : 1);
    ctx.restore();
  }
  ctx.restore();
  return lay;
}

function flame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, len: number, t: number, blue: boolean): void {
  const l = len * (0.85 + 0.15 * Math.sin(t / 30) + Math.random() * 0.12);
  const g = ctx.createLinearGradient(0, y, 0, y + l);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.2, blue ? "#9ee7ff" : "#ffe066");
  g.addColorStop(0.6, blue ? "#3a86ff" : "#ff7b00");
  g.addColorStop(1, blue ? "rgba(58,134,255,0)" : "rgba(255,60,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w * 0.6, y + l * 0.4, x, y + l);
  ctx.quadraticCurveTo(x + w * 0.6, y + l * 0.4, x + w / 2, y);
  ctx.closePath();
  ctx.fill();
}
