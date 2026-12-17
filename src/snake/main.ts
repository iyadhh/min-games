import { lockOrientation } from "../shared/orientation";
import { registerServiceWorker } from "../shared/pwa";
import { follow, targetScale, type Camera } from "./camera";
import { Input } from "../shared/input";
import { blip, vibrate } from "../shared/sound";
import { boostButton, drawOverlay, homeButton, inRect, menuButton, type OverlayButtons } from "../shared/ui";
import { drawHud } from "./hud";
import { renderWorld } from "./render";
import { ARENA, World } from "./world";

const BEST_KEY = "sn.best";
const canvas = document.getElementById("game") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const input = new Input(canvas, boostButton);

type State = "start" | "play" | "paused" | "dead";
let leaving = false;
let state: State = "start";
let world = new World(false);
let cam: Camera = { x: ARENA.w / 2, y: ARENA.h / 2, scale: 0.5 };
let buttons: OverlayButtons | null = null;
let deadAt = 0;
let finalScore = 0;
let finalKills = 0;
let deathTitle = "";
let newBest = false;
let best = readBest();
let eatSoundAt = 0;

function readBest(): number {
  try { return Number(localStorage.getItem(BEST_KEY) ?? 0); } catch { return 0; }
}
function saveBest(v: number): void {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage blocked */ }
}

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener("resize", resize);
resize();

function startGame(): void {
  world = new World(true);
  input.reset();
  const me = world.player!;
  cam = { x: me.head.x, y: me.head.y, scale: targetScale(canvas.clientWidth, canvas.clientHeight, me.radius) };
  world.onPlayerEat = (value) => {
    if (value >= 5) { blip(900 + value * 20, 0.12, 0.15); vibrate(value >= 10 ? 30 : 12); eatSoundAt = performance.now(); }
    else if (performance.now() - eatSoundAt > 70) { blip(500 + Math.random() * 300, 0.05, 0.06); eatSoundAt = performance.now(); }
  };
  world.onPlayerKill = () => { blip(220, 0.25, 0.25); vibrate(40); };
  world.onPlayerDeath = (killer, swallowed) => {
    deathTitle = !killer ? "You hit the wall!" : swallowed ? `${killer.style.name} ate you!` : `You crashed into ${killer.style.name}!`;
    finalScore = me.score;
    finalKills = me.kills;
    newBest = finalScore > best;
    if (newBest) { best = finalScore; saveBest(best); }
    deadAt = performance.now();
    state = "dead";
    vibrate(250);
    blip(160, 0.25, 0.4);
  };
  state = "play";
}

input.onTap = (x, y) => {
  if (state === "play" && inRect(menuButton(canvas.clientWidth), x, y)) {
    state = "paused";
    leaving = false;
    return;
  }
  // 🏠 asks first, so a stray touch while steering never ends the game.
  if (state === "play" && inRect(homeButton(canvas.clientWidth), x, y)) {
    state = "paused";
    leaving = true;
    return;
  }
  if (state === "paused") {
    if (inRect(buttons?.secondary ?? null, x, y)) location.href = "../";
    else if (inRect(buttons?.primary ?? null, x, y)) { state = "play"; input.reset(); }
    return;
  }
  if (!buttons || (state === "dead" && performance.now() - deadAt < 800)) return;
  if (inRect(buttons.primary, x, y)) startGame();
  else if (buttons.secondary && inRect(buttons.secondary, x, y)) location.href = "../";
};

const STEP = 1000 / 60;
let last = performance.now();
let acc = 0;
function frame(t: number): void {
  acc += Math.min(100, t - last);
  last = t;
  const me = world.player;
  if (state === "paused") acc = 0;
  while (acc >= STEP) {
    if (me?.alive) {
      if (input.angle !== null) me.target = input.angle;
      me.boosting = input.boost;
    }
    world.step();
    acc -= STEP;
  }
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (me?.alive) follow(cam, me.head.x, me.head.y, targetScale(w, h, me.radius));
  else if (state === "start") {
    cam.x = ARENA.w / 2 + Math.cos(t / 6000) * 300;
    cam.y = ARENA.h / 2 + Math.sin(t / 6000) * 600;
    cam.scale = targetScale(w, h, 30);
  }

  const dpr = canvas.width / w;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderWorld(ctx, world, cam, w, h, t);
  buttons = null;
  if (state === "play") drawHud(ctx, world, w, h, !!me?.boosting);
  else if (state === "paused") buttons = drawOverlay(ctx, w, h, leaving
    ? { title: "Leave the game?", sub: `Length ${me?.score ?? 0}`, primary: "Keep playing", secondary: "🏠 Games" }
    : { title: "Paused", sub: `Length ${me?.score ?? 0}`, primary: "Resume", secondary: "🏠 Games" });
  else if (state === "start") {
    buttons = drawOverlay(ctx, w, h, {
      title: "Noodle Rumble",
      sub: best ? `Best length ${best}` : "Eat glowing dots. Swallow smaller snakes.",
      big: "🐍",
      primary: "Play",
      secondary: "🏠 Games",
    });
  } else if (performance.now() - deadAt > 600) {
    buttons = drawOverlay(ctx, w, h, {
      title: deathTitle,
      big: String(finalScore),
      sub: newBest ? "🎉 New best length!" : `${finalKills} snakes eaten · best ${best}`,
      primary: "Play again",
      secondary: "🏠 Games",
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
registerServiceWorker("../");
lockOrientation("portrait");
