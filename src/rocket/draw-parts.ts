import type { PartId } from "./parts";

const STAGE_BANDS = ["#e63946", "#3a86ff", "#2a9d8f", "#f4a261", "#9b5de5"];

function cylinder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, edge = "#8a939d"): void {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, edge);
  g.addColorStop(0.3, base);
  g.addColorStop(0.55, "#ffffff");
  g.addColorStop(0.7, base);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function nozzle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, flare: number): void {
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, "#1e2229");
  g.addColorStop(0.45, color);
  g.addColorStop(1, "#1e2229");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y);
  ctx.lineTo(x + w * 0.7, y);
  ctx.lineTo(x + w * (0.5 + flare), y + h);
  ctx.lineTo(x + w * (0.5 - flare), y + h);
  ctx.closePath();
  ctx.fill();
}

/** Draws one part in a box (rocket, tray icons, drag ghost). `open` unfolds solar panels (0..1). */
export function drawPart(ctx: CanvasRenderingContext2D, part: PartId, x: number, y: number, w: number, h: number, stage = 0, open = 1): void {
  const band = STAGE_BANDS[Math.max(0, stage) % STAGE_BANDS.length];
  switch (part) {
    case "tankS": case "tankM": case "tankL": case "tankXL": case "tankXXL": {
      cylinder(ctx, x, y, w, h, "#eef1f4");
      ctx.fillStyle = band;
      ctx.fillRect(x, y + h * 0.42, w, Math.max(3, h * 0.1));
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y + h - 2, w, 2);
      if (part === "tankXL" || part === "tankXXL") {
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        for (let i = 1; i < 6; i++) ctx.fillRect(x, y + (h * i) / 6, w, 1.5);
      }
      if (part === "tankXXL") {
        ctx.fillStyle = band;
        ctx.fillRect(x, y + h * 0.15, w, Math.max(3, h * 0.05));
        ctx.fillRect(x, y + h * 0.8, w, Math.max(3, h * 0.05));
      }
      break;
    }
    case "spark":
      cylinder(ctx, x + w * 0.15, y, w * 0.7, h * 0.4, "#c9ced4");
      nozzle(ctx, x, y + h * 0.4, w, h * 0.6, "#6b7482", 0.36);
      break;
    case "thunder":
      cylinder(ctx, x + w * 0.1, y, w * 0.8, h * 0.38, "#b9bfc7");
      nozzle(ctx, x, y + h * 0.38, w, h * 0.62, "#454b55", 0.47);
      ctx.fillStyle = "#ffb703";
      ctx.fillRect(x + w * 0.1, y + h * 0.3, w * 0.8, 3);
      break;
    case "titan":
      cylinder(ctx, x + w * 0.05, y, w * 0.9, h * 0.35, "#9aa1ab");
      for (const k of [0, 1, 2]) nozzle(ctx, x + (w / 3) * k, y + h * 0.35, w / 3, h * 0.65, "#2e333b", 0.5);
      ctx.fillStyle = "#e63946";
      ctx.fillRect(x + w * 0.05, y + h * 0.28, w * 0.9, 3);
      break;
    case "nova":
      cylinder(ctx, x + w * 0.15, y, w * 0.7, h * 0.4, "#c9d6e8");
      nozzle(ctx, x, y + h * 0.4, w, h * 0.6, "#2b4c7e", 0.4);
      ctx.fillStyle = "#7fd3ff";
      ctx.fillRect(x + w * 0.12, y + h * 0.92, w * 0.76, h * 0.08);
      break;
    case "plasma":
      cylinder(ctx, x + w * 0.15, y, w * 0.7, h * 0.42, "#d9c9f5");
      nozzle(ctx, x, y + h * 0.42, w, h * 0.58, "#5b2a9e", 0.42);
      ctx.fillStyle = "#e07bff";
      ctx.fillRect(x + w * 0.15, y + h * 0.33, w * 0.7, 3);
      break;
    case "fusion": {
      cylinder(ctx, x + w * 0.08, y, w * 0.84, h * 0.4, "#f3e3b5", "#8a6d2a");
      nozzle(ctx, x, y + h * 0.4, w, h * 0.6, "#3a2c12", 0.5);
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = Math.max(2, h * 0.08);
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.22, w * 0.5, h * 0.12, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "sideTanks": {
      const sw = Math.max(6, w * 0.14);
      for (const sx of [x, x + w - sw]) {
        cylinder(ctx, sx, y + sw * 0.6, sw, h - sw * 0.6, "#e7ecf1");
        ctx.fillStyle = "#8a939d";
        ctx.beginPath();
        ctx.ellipse(sx + sw / 2, y + sw * 0.6, sw / 2, sw * 0.6, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = band;
        ctx.fillRect(sx, y + h * 0.5, sw, 3);
      }
      break;
    }
    case "parachute":
      ctx.fillStyle = "#ff7b00";
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.3);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(1, w * 0.1);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + h * 0.5);
      ctx.lineTo(x + w * 0.8, y + h * 0.5);
      ctx.stroke();
      break;
    case "autopilot":
      ctx.fillStyle = "#2b2d42";
      ctx.beginPath();
      ctx.roundRect(x, y + h * 0.3, w, h * 0.7, 3);
      ctx.fill();
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h * 0.62, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#c9ced4";
      ctx.lineWidth = Math.max(1, w * 0.08);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h * 0.3);
      ctx.lineTo(x + w / 2, y);
      ctx.stroke();
      break;
    case "warp": {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "#5b21b6");
      g.addColorStop(0.5, "#e9d5ff");
      g.addColorStop(1, "#5b21b6");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, h / 2);
      ctx.fill();
      ctx.fillStyle = "rgba(233,213,255,0.9)";
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x + (w * i) / 4, y + h / 2, h * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "ion": {
      cylinder(ctx, x + w * 0.2, y, w * 0.6, h * 0.55, "#dfe7f5");
      ctx.fillStyle = "#1b2a4a";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.75, w * 0.38, h * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#5ee0ff";
      ctx.lineWidth = Math.max(1.5, w * 0.05);
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.75, w * 0.28, h * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "nose": case "aeroNose": {
      const aero = part === "aeroNose";
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, aero ? "#1d2433" : "#b8202c");
      g.addColorStop(0.45, aero ? "#5a6c8f" : "#ff4d5a");
      g.addColorStop(1, aero ? "#141a26" : "#a31b26");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      if (aero) {
        ctx.quadraticCurveTo(x + w * 0.1, y + h * 0.25, x + w / 2, y);
        ctx.quadraticCurveTo(x + w * 0.9, y + h * 0.25, x + w, y + h);
      } else {
        ctx.quadraticCurveTo(x + w * 0.05, y + h * 0.3, x + w / 2, y);
        ctx.quadraticCurveTo(x + w * 0.95, y + h * 0.3, x + w, y + h);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = aero ? "#ffd60a" : "#bfe6ff";
      if (aero) ctx.fillRect(x + w * 0.2, y + h * 0.78, w * 0.6, h * 0.04);
      else {
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h * 0.62, w * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "decoupler":
      ctx.fillStyle = "#222";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#ffd60a";
      for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, y, 4, h);
      break;
    case "shield":
      ctx.fillStyle = "#8a4b2a";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#c46a35";
      for (let i = 2; i < w; i += 7) ctx.fillRect(x + i, y + 2, 4, h - 4);
      break;
    case "fins":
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
    case "boosters": case "heavyBoosters": {
      const bw = part === "heavyBoosters" ? 20 : 14;
      for (const bx of [x, x + w - bw]) {
        cylinder(ctx, bx, y + bw, bw, h - bw, part === "heavyBoosters" ? "#f5e6c8" : "#eef1f4");
        ctx.fillStyle = part === "heavyBoosters" ? "#2b2d42" : "#e63946";
        ctx.beginPath();
        ctx.moveTo(bx, y + bw);
        ctx.lineTo(bx + bw / 2, y);
        ctx.lineTo(bx + bw, y + bw);
        ctx.fill();
        ctx.fillStyle = "#3a3f47";
        ctx.fillRect(bx + 2, y + h, bw - 4, 7);
      }
      break;
    }
    case "solar": {
      const span = ((w - 40) / 2) * open;
      ctx.fillStyle = "#9aa1ab";
      ctx.fillRect(x + w / 2 - 20 - span, y + h / 2 - 1.5, span * 2 + 40, 3);
      for (const side of [-1, 1]) {
        const px = side < 0 ? x + w / 2 - 22 - span : x + w / 2 + 22;
        const g = ctx.createLinearGradient(px, y, px + span, y + h);
        g.addColorStop(0, "#1d4ed8");
        g.addColorStop(1, "#38bdf8");
        ctx.fillStyle = g;
        ctx.fillRect(px, y, span, h);
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 1;
        for (let k = 1; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(px + (span * k) / 3, y);
          ctx.lineTo(px + (span * k) / 3, y + h);
          ctx.stroke();
        }
      }
      break;
    }
    case "scanner": {
      ctx.fillStyle = "#c9ced4";
      ctx.fillRect(x + w * 0.1, y + h * 0.55, w * 0.25, h * 0.15);
      ctx.fillStyle = "#ffd166";
      ctx.beginPath();
      ctx.ellipse(x + w * 0.62, y + h * 0.45, w * 0.32, h * 0.42, -0.5, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.fillStyle = "#e0a100";
      ctx.beginPath();
      ctx.arc(x + w * 0.62, y + h * 0.45, w * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

/** Box (w, h) a part looks right in when drawn on its own. */
const ICON_BOX: Partial<Record<PartId, [number, number]>> = {
  nose: [22, 30], aeroNose: [18, 34], fins: [34, 26], boosters: [34, 38], heavyBoosters: [38, 40], decoupler: [30, 8],
  shield: [30, 9], tankS: [22, 22], tankM: [22, 32], tankL: [22, 40], tankXL: [26, 44], titan: [32, 30], ion: [26, 26],
  solar: [80, 16], scanner: [26, 26], plasma: [26, 30], fusion: [34, 34], tankXXL: [28, 46], sideTanks: [34, 40],
  parachute: [18, 24], autopilot: [18, 26], warp: [34, 12],
};

/** A small canvas with a part drawn in it (tray cards, shop rows, drag ghost). */
export function partIcon(part: PartId, w = 40, h = 44): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const [bw, bh] = ICON_BOX[part] ?? [24, 30];
  const k = Math.min(1, (w - 2) / bw, (h - 2) / bh) * (w / 40);
  ctx.translate(w / 2, h / 2);
  ctx.scale(k, k);
  drawPart(ctx, part, -bw / 2, -bh / 2, bw, bh, 0);
  return c;
}
