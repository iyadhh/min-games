import { lockOrientation } from "../shared/orientation";
import { registerServiceWorker } from "../shared/pwa";
import { Game } from "./game";
import { H, W } from "./layout";
import { MENU_BTN, MUTE_BTN, render } from "./render";
import { inBinButton } from "./bin-ui";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const game = new Game();
let scale = 1;
let offX = 0;
let offY = 0;

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  scale = Math.min(cw / W, ch / H);
  offX = (cw - W * scale) / 2;
  offY = (ch - H * scale) / 2;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
}
window.addEventListener("resize", resize);
resize();

function toGame(e: PointerEvent): { x: number; y: number } {
  return { x: (e.clientX - offX) / scale, y: (e.clientY - offY) / scale };
}

let aiming = false;
canvas.addEventListener("pointerdown", (e) => {
  const p = toGame(e);
  if (p.x >= MUTE_BTN.x && p.x <= MUTE_BTN.x + MUTE_BTN.w && p.y >= MUTE_BTN.y && p.y <= MUTE_BTN.y + MUTE_BTN.h) {
    game.fx.toggleMute();
    return;
  }
  if (p.x >= MENU_BTN.x && p.x <= MENU_BTN.x + MENU_BTN.w && p.y >= MENU_BTN.y && p.y <= MENU_BTN.y + MENU_BTN.h) {
    if (game.over || game.score.value === 0 || confirm("Leave this game? Your current score will be lost.")) location.href = "../";
    return;
  }
  if (game.over) {
    if (p.y > H / 2 + 60 && p.y < H / 2 + 134) game.restart();
    return;
  }
  if (inBinButton(p.x, p.y)) {
    game.toggleBin();
    return;
  }
  if (game.binning) {
    game.binAt(p.x, p.y);
    return;
  }
  aiming = true;
  canvas.setPointerCapture(e.pointerId);
  game.aim(p.x);
});
canvas.addEventListener("pointermove", (e) => {
  if (aiming || e.pointerType === "mouse") game.aim(toGame(e).x);
});
canvas.addEventListener("pointerup", () => {
  if (!aiming) return;
  aiming = false;
  game.drop();
});
canvas.addEventListener("pointercancel", () => (aiming = false));

const STEP = 1000 / 60;
let last = performance.now();
let acc = 0;
function frame(t: number): void {
  acc += Math.min(100, t - last);
  last = t;
  while (acc >= STEP) {
    game.step(STEP);
    acc -= STEP;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
registerServiceWorker("../");
lockOrientation("portrait");
