import type { Design, Placed } from "./design";
import type { PartId } from "./parts";

export const CORE_W = 40;
const H: Partial<Record<PartId, number>> = { spark: 22, thunder: 26, nova: 24, tankS: 24, tankM: 38, tankL: 56, decoupler: 8, nose: 36, shield: 9 };
export const STAGE_COLORS = ["#e63946", "#3a86ff", "#2a9d8f", "#f4a261", "#9b5de5"];

export interface Block { placed: Placed; part: PartId; stage: number; x: number; y: number; w: number; h: number; }
export interface Layout { blocks: Block[]; top: number; stageSpans: { stage: number; top: number; bottom: number }[]; }

/** Stacks the rocket from `from` stage upward. y = 0 is the bottom of the engine; up is negative. */
export function layout(d: Design, from = 0): Layout {
  const blocks: Block[] = [];
  const spans: Layout["stageSpans"] = [];
  let y = 0;
  for (let i = from; i < d.stages.length; i++) {
    const s = d.stages[i];
    const bottom = y;
    const engine = s.engine ?? "spark";
    const eh = H[engine]!;
    if (s.engine) blocks.push({ placed: { kind: "engine", stage: i }, part: s.engine, stage: i, x: -CORE_W / 2, y: y - eh, w: CORE_W, h: eh });
    y -= s.engine ? eh : 10;
    s.tanks.forEach((t, k) => {
      const th = H[t]!;
      blocks.push({ placed: { kind: "tank", stage: i, index: k }, part: t, stage: i, x: -CORE_W / 2, y: y - th, w: CORE_W, h: th });
      y -= th;
    });
    if (s.tanks.length === 0) y -= 18;
    spans.push({ stage: i, top: y, bottom });
    if (i < d.stages.length - 1) {
      blocks.push({ placed: { kind: "decoupler", stage: i }, part: "decoupler", stage: i, x: -CORE_W / 2 - 2, y: y - H.decoupler!, w: CORE_W + 4, h: H.decoupler! });
      y -= H.decoupler!;
    }
  }
  if (d.shield) {
    blocks.push({ placed: { kind: "shield" }, part: "shield", stage: -1, x: -CORE_W / 2 - 3, y: y - H.shield!, w: CORE_W + 6, h: H.shield! });
    y -= H.shield!;
  }
  if (d.nose) {
    blocks.push({ placed: { kind: "nose" }, part: "nose", stage: -1, x: -CORE_W / 2, y: y - H.nose!, w: CORE_W, h: H.nose! });
    y -= H.nose!;
  }
  if (from === 0 && d.stages.length) {
    const s0 = spans[0];
    if (d.fins) blocks.push({ placed: { kind: "fins" }, part: "fins", stage: 0, x: -CORE_W / 2 - 16, y: -30, w: CORE_W + 32, h: 30 });
    if (d.boosters) blocks.push({ placed: { kind: "boosters" }, part: "boosters", stage: 0, x: -CORE_W / 2 - 22, y: s0.top + 10, w: CORE_W + 44, h: -s0.top - 10 });
  }
  return { blocks, top: y, stageSpans: spans };
}

function cylinder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string): void {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#9aa3ad");
  g.addColorStop(0.35, base);
  g.addColorStop(0.6, base);
  g.addColorStop(1, "#7d8690");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** Draws one part in a box (used for the rocket and the tray icons). */
export function drawPart(ctx: CanvasRenderingContext2D, part: PartId, x: number, y: number, w: number, h: number, stage = 0): void {
  const band = STAGE_COLORS[Math.max(0, stage) % STAGE_COLORS.length];
  switch (part) {
    case "tankS": case "tankM": case "tankL": {
      cylinder(ctx, x, y, w, h, "#f4f6f8");
      ctx.fillStyle = band;
      ctx.fillRect(x, y + h * 0.42, w, Math.max(3, h * 0.12));
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      break;
    }
    case "spark": case "thunder": case "nova": {
      const col = part === "spark" ? "#596270" : part === "thunder" ? "#3b3f47" : "#2b4c7e";
      cylinder(ctx, x + w * 0.15, y, w * 0.7, h * 0.4, "#c9ced4");
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, y + h * 0.4);
      ctx.lineTo(x + w * 0.7, y + h * 0.4);
      ctx.lineTo(x + w * (part === "thunder" ? 0.95 : 0.85), y + h);
      ctx.lineTo(x + w * (part === "thunder" ? 0.05 : 0.15), y + h);
      ctx.closePath();
      ctx.fill();
      if (part === "nova") { ctx.fillStyle = "#7fd3ff"; ctx.fillRect(x + w * 0.2, y + h * 0.9, w * 0.6, h * 0.1); }
      break;
    }
    case "nose": {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#b8202c");
      g.addColorStop(0.4, "#ff4d5a");
      g.addColorStop(1, "#a31b26");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.quadraticCurveTo(x + w * 0.05, y + h * 0.3, x + w / 2, y);
      ctx.quadraticCurveTo(x + w * 0.95, y + h * 0.3, x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#bfe6ff";
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h * 0.62, w * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "decoupler": {
      ctx.fillStyle = "#222";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#ffd60a";
      for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y, 4, h);
      break;
    }
    case "shield": {
      ctx.fillStyle = "#8a4b2a";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#c46a35";
      for (let i = 2; i < w; i += 7) ctx.fillRect(x + i, y + 2, 4, h - 4);
      break;
    }
    case "fins": {
      ctx.fillStyle = "#d62839";
      ctx.beginPath();
      ctx.moveTo(x + 16, y);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + 16, y + h * 0.8);
      ctx.moveTo(x + w - 16, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w - 16, y + h * 0.8);
      ctx.fill();
      break;
    }
    case "boosters": {
      for (const bx of [x, x + w - 14]) {
        cylinder(ctx, bx, y + 12, 14, h - 12, "#eef1f4");
        ctx.fillStyle = "#e63946";
        ctx.beginPath();
        ctx.moveTo(bx, y + 12);
        ctx.lineTo(bx + 7, y);
        ctx.lineTo(bx + 14, y + 12);
        ctx.fill();
        ctx.fillStyle = "#444";
        ctx.fillRect(bx + 2, y + h, 10, 6);
      }
      break;
    }
  }
}

export interface DrawOpts { from?: number; boosters?: boolean; flame?: number; boosterFlame?: number; highlight?: number | null; t?: number; }

/** Draws the rocket with its base centred at (cx, baseY), `scale` px per unit. */
export function drawRocket(ctx: CanvasRenderingContext2D, d: Design, cx: number, baseY: number, scale: number, o: DrawOpts = {}): Layout {
  const lay = layout(d, o.from ?? 0);
  const t = o.t ?? 0;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  if (o.flame) flame(ctx, 0, 0, CORE_W * 0.55, 30 + 50 * o.flame, t);
  const boosters = lay.blocks.find((b) => b.part === "boosters");
  if (boosters && o.boosterFlame && o.boosters !== false) {
    for (const bx of [boosters.x + 7, boosters.x + boosters.w - 7]) flame(ctx, bx, boosters.y + boosters.h + 6, 12, 25 + 30 * o.boosterFlame, t + bx);
  }
  if (o.highlight !== undefined && o.highlight !== null) {
    const span = lay.stageSpans.find((s) => s.stage === o.highlight);
    if (span) {
      ctx.fillStyle = "rgba(255,214,10,0.25)";
      ctx.strokeStyle = "#ffd60a";
      ctx.lineWidth = 2 / scale;
      ctx.fillRect(-CORE_W / 2 - 8, span.top - 4, CORE_W + 16, span.bottom - span.top + 8);
      ctx.strokeRect(-CORE_W / 2 - 8, span.top - 4, CORE_W + 16, span.bottom - span.top + 8);
    }
  }
  const order = [...lay.blocks].sort((a, b) => Number(b.part === "fins" || b.part === "boosters") - Number(a.part === "fins" || a.part === "boosters"));
  for (const b of order) {
    if (b.part === "boosters" && o.boosters === false) continue;
    drawPart(ctx, b.part, b.x, b.y, b.w, b.h, b.stage);
  }
  ctx.restore();
  return lay;
}

function flame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, len: number, t: number): void {
  const l = len * (0.85 + 0.15 * Math.sin(t / 30) + Math.random() * 0.1);
  const g = ctx.createLinearGradient(0, y, 0, y + l);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.2, "#ffe066");
  g.addColorStop(0.6, "#ff7b00");
  g.addColorStop(1, "rgba(255,60,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w * 0.6, y + l * 0.4, x, y + l);
  ctx.quadraticCurveTo(x + w * 0.6, y + l * 0.4, x + w / 2, y);
  ctx.closePath();
  ctx.fill();
}
