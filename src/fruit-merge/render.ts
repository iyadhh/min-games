import { FRUITS } from "./fruits";
import type { Game } from "./game";
import { BOX, DANGER_Y, DROP_Y, H, W } from "./layout";
import { drawBinButton, drawBinMode } from "./bin-ui";

const INK = "#4a3b2f";
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export const MUTE_BTN = { x: W - 44, y: 18, w: 32, h: 32 };
export const MENU_BTN = { x: W - 88, y: 18, w: 32, h: 32 };

export function drawFruit(ctx: CanvasRenderingContext2D, tier: number, x: number, y: number, angle: number, alpha = 1): void {
  const f = FRUITS[tier];
  const r = f.radius;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, lighten(f.color));
  g.addColorStop(0.7, f.color);
  g.addColorStop(1, f.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  // stem and leaf
  ctx.strokeStyle = "#6b4226";
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.85);
  ctx.lineTo(r * 0.08, -r * 1.12);
  ctx.stroke();
  ctx.fillStyle = "#4caf50";
  ctx.beginPath();
  ctx.ellipse(r * 0.28, -r * 1.02, r * 0.22, r * 0.1, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // shine
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.18, r * 0.1, -0.7, 0, Math.PI * 2);
  ctx.fill();
  // face
  const e = Math.max(1.6, r * 0.09);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.02, e, 0, Math.PI * 2);
  ctx.arc(r * 0.25, -r * 0.02, e, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.2, r * 0.05);
  ctx.beginPath();
  ctx.arc(0, r * 0.12, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,120,140,0.45)";
  ctx.beginPath();
  ctx.arc(-r * 0.42, r * 0.15, r * 0.1, 0, Math.PI * 2);
  ctx.arc(r * 0.42, r * 0.15, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function lighten(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * 0.45);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

export function render(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = "#fdf3e3";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  if (game.fx.shake > 0.3) ctx.translate((Math.random() - 0.5) * game.fx.shake, (Math.random() - 0.5) * game.fx.shake);

  // box
  ctx.fillStyle = "#f6e3c4";
  roundRect(ctx, BOX.left, BOX.top, BOX.right - BOX.left, BOX.bottom - BOX.top, 18);
  ctx.fill();
  ctx.strokeStyle = "#d9b98c";
  ctx.lineWidth = 4;
  ctx.stroke();

  // danger line
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = game.warning > 0 ? `rgba(230,40,60,${0.4 + 0.6 * Math.abs(Math.sin(game.now / 120))})` : "rgba(200,80,80,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(BOX.left + 6, DANGER_Y);
  ctx.lineTo(BOX.right - 6, DANGER_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  // aim guide and the fruit in hand
  if (!game.over) {
    const ready = game.canDrop;
    ctx.strokeStyle = "rgba(74,59,47,0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(game.aimX, DROP_Y);
    ctx.lineTo(game.aimX, BOX.bottom);
    ctx.stroke();
    drawFruit(ctx, game.current, game.aimX, DROP_Y, 0, ready && !game.binning ? 1 : 0.4);
  }

  for (const f of game.fruits) drawFruit(ctx, f.tier, f.position.x, f.position.y, f.angle);
  if (game.binning) drawBinMode(ctx, game);

  for (const p of game.fx.particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  for (const p of game.fx.popups) {
    ctx.globalAlpha = p.life;
    ctx.font = `800 20px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#fff";
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = INK;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawHud(ctx, game);
  if (game.over) drawGameOver(ctx, game);
}

function drawHud(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(String(game.score.value), 16, 50);
  ctx.font = `600 14px ${FONT}`;
  ctx.globalAlpha = 0.6;
  ctx.fillText(`BEST ${Math.max(game.best, game.score.value)}`, 18, 72);
  ctx.globalAlpha = 1;

  // next fruit
  ctx.textAlign = "center";
  ctx.font = `700 12px ${FONT}`;
  ctx.globalAlpha = 0.6;
  ctx.fillText("NEXT", W - 148, 30);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(W - 148, 56);
  ctx.scale(0.8, 0.8);
  drawFruit(ctx, game.next, 0, 0, 0);
  ctx.restore();

  drawBinButton(ctx, game);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";

  // mute button
  ctx.font = `20px ${FONT}`;
  ctx.fillText(game.fx.muted ? "🔇" : "🔊", MUTE_BTN.x + MUTE_BTN.w / 2, MUTE_BTN.y + 23);
  ctx.fillText("🏠", MENU_BTN.x + MENU_BTN.w / 2, MENU_BTN.y + 23);
}

function drawGameOver(ctx: CanvasRenderingContext2D, game: Game): void {
  ctx.fillStyle = "rgba(253,243,227,0.85)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText("Game over", W / 2, H / 2 - 70);
  ctx.font = `800 56px ${FONT}`;
  ctx.fillText(String(game.score.value), W / 2, H / 2);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(game.newBest ? "🎉 New best!" : `Best ${game.best}`, W / 2, H / 2 + 36);
  ctx.fillStyle = "#ef6f3c";
  roundRect(ctx, W / 2 - 90, H / 2 + 70, 180, 54, 27);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText("Play again", W / 2, H / 2 + 104);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
