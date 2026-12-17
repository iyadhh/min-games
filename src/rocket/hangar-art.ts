import { CORE_W, STAGE_COLORS, type Layout } from "./draw-rocket";

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Night launch site behind the rocket: sky, stars, hills, floodlights, pad. */
export function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, padY: number, t: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, padY);
  sky.addColorStop(0, "#0a1030");
  sky.addColorStop(0.7, "#1d2b6b");
  sky.addColorStop(1, "#3b4f9a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 50; i++) {
    const tw = 0.5 + 0.5 * Math.sin(t / 600 + i);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * tw * hash(i + 3)})`;
    ctx.fillRect(hash(i) * w, hash(i + 50) * padY * 0.8, 1.5, 1.5);
  }
  // distant hills
  ctx.fillStyle = "#18224d";
  ctx.beginPath();
  ctx.moveTo(0, padY);
  for (let x = 0; x <= w; x += 10) ctx.lineTo(x, padY - 20 - 16 * Math.sin(x / 37) - 10 * Math.sin(x / 13));
  ctx.lineTo(w, padY);
  ctx.fill();
  // floodlight beams
  for (const side of [-1, 1]) {
    const bx = w / 2 + side * w * 0.48;
    const g = ctx.createLinearGradient(bx, padY, w / 2, padY * 0.3);
    g.addColorStop(0, "rgba(255,240,200,0.22)");
    g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx, padY);
    ctx.lineTo(w / 2 - side * 10, padY * 0.15);
    ctx.lineTo(w / 2 + side * 70, padY * 0.15);
    ctx.fill();
  }
  // ground and pad
  ctx.fillStyle = "#23283b";
  ctx.fillRect(0, padY, w, h - padY);
  ctx.fillStyle = "#4b5270";
  ctx.fillRect(w / 2 - w * 0.36, padY, w * 0.72, 8);
  ctx.fillStyle = "#ffd60a";
  for (let x = w / 2 - w * 0.36; x < w / 2 + w * 0.36; x += 16) ctx.fillRect(x, padY + 8, 8, 3);
}

/** Gantry tower beside the rocket, as tall as the rocket. */
export function drawGantry(ctx: CanvasRenderingContext2D, x: number, padY: number, height: number): void {
  const top = padY - height;
  ctx.strokeStyle = "#7a8299";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, top, 18, height);
  ctx.beginPath();
  for (let y = top; y < padY; y += 18) {
    ctx.moveTo(x, y);
    ctx.lineTo(x + 18, y + 18);
    ctx.moveTo(x + 18, y);
    ctx.lineTo(x, y + 18);
  }
  ctx.stroke();
  ctx.fillStyle = "#ff4d5a";
  ctx.beginPath();
  ctx.arc(x + 9, top - 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** Coloured brackets with S1, S2... to the left of the rocket. */
export function drawStageBrackets(ctx: CanvasRenderingContext2D, lay: Layout, cx: number, baseY: number, scale: number): void {
  ctx.font = "800 11px system-ui, sans-serif";
  ctx.textAlign = "right";
  for (const s of lay.stageSpans) {
    const x = cx - (CORE_W / 2 + 30) * scale;
    const y0 = baseY + s.top * scale;
    const y1 = baseY + s.bottom * scale;
    ctx.strokeStyle = STAGE_COLORS[s.stage % STAGE_COLORS.length];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 6, y0 + 2);
    ctx.lineTo(x, y0 + 2);
    ctx.lineTo(x, y1 - 2);
    ctx.lineTo(x + 6, y1 - 2);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillText(`S${s.stage + 1}`, x - 4, (y0 + y1) / 2 + 4);
  }
}

/** Glowing drop target: a stage (tanks, engines) or the whole rocket (other parts). */
export function drawDropTarget(ctx: CanvasRenderingContext2D, lay: Layout, stage: number | null, cx: number, baseY: number, scale: number, label: string, t: number): void {
  const span = stage === null ? { top: lay.top, bottom: 0 } : lay.stageSpans.find((s) => s.stage === stage);
  if (!span) return;
  const pad = 10;
  const x = cx - (CORE_W / 2 + pad) * scale;
  const y = baseY + span.top * scale - pad;
  const w = (CORE_W + pad * 2) * scale;
  const hgt = (span.bottom - span.top) * scale + pad * 2;
  const a = 0.55 + 0.35 * Math.sin(t / 120);
  ctx.fillStyle = `rgba(255,214,10,${0.18 * a})`;
  ctx.strokeStyle = `rgba(255,214,10,${a})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.roundRect(x, y, w, hgt, 12);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  const ly = Math.max(40, y - 8);
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = "#ffd60a";
  ctx.beginPath();
  ctx.roundRect(cx - tw / 2, ly - 15, tw, 20, 10);
  ctx.fill();
  ctx.fillStyle = "#2a2100";
  ctx.fillText(label, cx, ly);
}
