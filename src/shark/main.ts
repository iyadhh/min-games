import { lockOrientation } from "../shared/orientation";
import { Input } from "../shared/input";
import { registerServiceWorker } from "../shared/pwa";
import { blip, crunch, vibrate } from "../shared/sound";
import { boostButton, drawOverlay, homeButton, inRect, menuButton, type OverlayButtons } from "../shared/ui";
import { drawHud } from "./hud";
import { OCEAN } from "./ocean";
import { render, targetScale, type Camera } from "./render";
import { EVOLUTIONS } from "./rules";
import { World, type WorldEvents } from "./world";

const BEST_KEY = "db.best";
const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const input = new Input(canvas, boostButton);

type State = "start" | "play" | "paused" | "dead";
let leaving = false;
let state: State = "start";
let world = new World(true);
let cam: Camera = { x: world.player.x, y: world.player.y, scale: 0.8 };
let buttons: OverlayButtons | null = null;
let deadAt = 0;
let newBest = false;
let best = readBest();

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY) ?? 0); } catch { return 0; }
}
function saveBest(v: number): void {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage blocked */ }
}

function resize(): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener("resize", resize);
resize();

const events: Partial<WorldEvents> = {
  bite: (combo, big) => {
    crunch(big ? 0.3 : 0.18);
    blip(380 + combo * 90, 0.08, 0.08);
    vibrate(big ? 30 : 10);
  },
  levelUp: () => { blip(440, 0.2, 0.3); setTimeout(() => blip(660, 0.2, 0.35), 150); vibrate(80); },
  mission: () => { blip(880, 0.15, 0.2); vibrate(40); },
  power: () => { blip(600, 0.15, 0.25); vibrate(25); },
  hurt: () => { blip(200, 0.15, 0.15); vibrate(60); },
  die: () => {
    newBest = world.score > best;
    if (newBest) { best = world.score; saveBest(best); }
    deadAt = performance.now();
    state = "dead";
    crunch(0.4);
    vibrate(250);
  },
};

function startGame(): void {
  world = new World(false, events);
  input.reset();
  cam = { x: world.player.x, y: world.player.y, scale: targetScale(canvas.clientWidth, canvas.clientHeight, world.player.size) };
  state = "play";
}

input.onTap = (x, y) => {
  if (state === "play") {
    if (inRect(menuButton(canvas.clientWidth), x, y)) { state = "paused"; leaving = false; }
    // 🏠 asks first, so a stray touch while steering never ends the game.
    else if (inRect(homeButton(canvas.clientWidth), x, y)) { state = "paused"; leaving = true; }
    return;
  }
  if (!buttons || (state === "dead" && performance.now() - deadAt < 800)) return;
  if (inRect(buttons.primary, x, y)) {
    if (state === "paused") { state = "play"; input.reset(); } else startGame();
  } else if (inRect(buttons.secondary, x, y)) location.href = "../";
};

const STEP = 1000 / 60;
let last = performance.now();
let acc = 0;
function frame(t: number): void {
  acc += Math.min(100, t - last);
  last = t;
  if (state === "paused") acc = 0;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  while (acc >= STEP) {
    world.step(state === "play" ? input.angle : null, state === "play" && input.boost, input.strength);
    acc -= STEP;
  }
  const p = world.player;
  const scale = targetScale(w, h, p.size);
  world.view = { w: w / 2 / cam.scale, h: h / 2 / cam.scale };
  cam.x += (p.x - cam.x) * 0.15;
  cam.y += (Math.max(-h * 0.2 / cam.scale, Math.min(OCEAN.h + 120, p.y)) - cam.y) * 0.15;
  cam.scale += (scale - cam.scale) * 0.03;

  const dpr = canvas.width / w;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  render(ctx, world, cam, w, h, t);
  buttons = null;
  if (state === "play") drawHud(ctx, world, cam, w, h, t);
  else if (state === "paused") buttons = drawOverlay(ctx, w, h, leaving
    ? { title: "Leave the game?", sub: `Score ${world.score}`, primary: "Keep playing", secondary: "🏠 Games" }
    : { title: "Paused", sub: `Score ${world.score}`, primary: "Resume", secondary: "🏠 Games" });
  else if (state === "start") {
    buttons = drawOverlay(ctx, w, h, {
      title: "Deep Bite",
      big: "🦈",
      sub: best ? `Best score ${best}` : "Eat smaller fish. Never bite bigger ones.",
      primary: "Play",
      secondary: "🏠 Games",
    });
  } else if (performance.now() - deadAt > 600) {
    buttons = drawOverlay(ctx, w, h, {
      title: world.deathReason,
      big: String(world.score),
      sub: newBest ? `🎉 New best! · ${EVOLUTIONS[world.evolution].name}` : `${EVOLUTIONS[world.evolution].name} · best ${best}`,
      primary: "Play again",
      secondary: "🏠 Games",
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
registerServiceWorker("../");
lockOrientation("portrait");
