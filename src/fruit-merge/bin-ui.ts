import { MAX_BINS } from "./bins";
import { FRUITS } from "./fruits";
import type { Game } from "./game";
import { BOX, W } from "./layout";

const INK = "#4a3b2f";
const ACCENT = "#ef6f3c";
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** The bin button, between the score and the next fruit. */
export const BIN_BTN = { x: 130, y: 18, w: 72, h: 42 };

export function inBinButton(x: number, y: number): boolean {
  const b = BIN_BTN;
  return x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 12;
}

export function drawBinButton(ctx: CanvasRenderingContext2D, game: Game): void {
  const b = BIN_BTN;
  const { count } = game.bins;
  const since = game.now - game.binEarnedAt;
  const pulse = since < 1200 ? 1 + 0.18 * Math.sin((since / 1200) * Math.PI * 3) * (1 - since / 1200) : 1;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.globalAlpha = count > 0 || game.binning ? 1 : 0.5;
  pill(ctx, -b.w / 2, -b.h / 2, b.w, b.h, b.h / 2);
  ctx.fillStyle = game.binning ? ACCENT : "#fffaf1";
  ctx.fill();
  ctx.lineWidth = game.binning ? 3 : 2;
  ctx.strokeStyle = game.binning ? "#fff" : "#d9b98c";
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `22px ${FONT}`;
  ctx.fillText("🗑️", -14, 1);
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = game.binning ? "#fff" : INK;
  ctx.fillText(`×${count}`, 18, 2);
  ctx.restore();

  // progress toward the next bin
  if (count < MAX_BINS) {
    const p = game.bins.progress(game.score.value);
    const y = b.y + b.h + 5;
    ctx.fillStyle = "rgba(74,59,47,0.15)";
    pill(ctx, b.x + 8, y, b.w - 16, 5, 2.5);
    ctx.fill();
    if (p > 0) {
      ctx.fillStyle = ACCENT;
      pill(ctx, b.x + 8, y, Math.max(5, (b.w - 16) * p), 5, 2.5);
      ctx.fill();
    }
  }
  ctx.textBaseline = "alphabetic";
}

/** While the bin is picked: a hint and a ring around every fruit. */
export function drawBinMode(ctx: CanvasRenderingContext2D, game: Game): void {
  const glow = 0.5 + 0.5 * Math.sin(game.now / 140);
  ctx.save();
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = `rgba(239,111,60,${0.45 + 0.45 * glow})`;
  for (const f of game.fruits) {
    ctx.beginPath();
    ctx.arc(f.position.x, f.position.y, FRUITS[f.tier].radius + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const text = "Tap a fruit to throw it away";
  ctx.font = `800 17px ${FONT}`;
  const tw = ctx.measureText(text).width + 32;
  const y = BOX.top + 34;
  pill(ctx, W / 2 - tw / 2, y - 18, tw, 36, 18);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, W / 2, y + 1);
  ctx.restore();
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
