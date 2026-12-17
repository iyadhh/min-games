import { lockOrientation } from "../shared/orientation";
import { registerServiceWorker } from "../shared/pwa";
import { safeInsets } from "../shared/safe";
import { blip, crunch, vibrate } from "../shared/sound";
import { drawHomeButton, drawMenuButton, homeButton, inRect, menuButton, type Rect } from "../shared/ui";
import type { Level } from "./level";
import { buildLevel, endlessLevel, LEVELS } from "./levels";
import { solve } from "./bot";
import { renderMenu } from "./menu";
import { Music } from "./music";
import { clonePlayer, DT, newPlayer, progress, step, type Player } from "./physics";
import { COLORS, drawParticles, drawPlayer, drawWorld, Fx, makeView } from "./render";
import { loadSave, writeSave } from "./save";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>("game");
const ctx = canvas.getContext("2d")!;
const save = loadSave();
const music = new Music();
music.muted = save.muted;
const fx = new Fx();

type State = "menu" | "play" | "dead" | "paused" | "done";
let state: State = "menu";
let levelId = LEVELS[0].id;
let lv: Level = buildLevel(LEVELS[0]);
let p: Player = newPlayer(lv);
let checkpoint: Player | null = null;
let attempt = 1;
let deadAt = 0;
let holds = 0;
let keyHold = false;
let flash = 0;
let newBest = "";
let newBestAt = 0;
/** Hidden test mode (?demo): the level plays itself with the bot's proven inputs. */
const demo = new URLSearchParams(location.search).has("demo");
let demoInputs: boolean[] = [];
let demoSteps = 0;

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
}
window.addEventListener("resize", resize);
resize();

const levelInfo = () => LEVELS.find((l) => l.id === levelId);
const flagButton = (): Rect => ({ x: 14, y: canvas.clientHeight - 84 - safeInsets().bottom, w: 64, h: 64 });

function showMenu(): void {
  state = "menu";
  music.stop();
  $("menu").hidden = false;
  $("pause").hidden = true;
  $("done").hidden = true;
  renderMenu(save, play, () => writeSave(save));
}

function play(id: string): void {
  levelId = id;
  lv = id === "endless" ? endlessLevel(Date.now() % 100000) : buildLevel(levelInfo()!);
  attempt = 1;
  checkpoint = null;
  if (demo) { demoInputs = solve(lv, 3_000_000).inputs; demoSteps = 0; }
  $("menu").hidden = true;
  $("done").hidden = true;
  $("pause").hidden = true;
  lockOrientation("landscape");
  startAttempt(true);
}

function startAttempt(restartMusic: boolean): void {
  p = checkpoint && save.practice ? clonePlayer(checkpoint) : newPlayer(lv);
  holds = 0;
  state = "play";
  if (restartMusic || !save.practice) music.start(lv.bpm, LEVELS.findIndex((l) => l.id === levelId) + 1);
}

function die(): void {
  state = "dead";
  deadAt = performance.now();
  flash = 1;
  fx.burst(p.x + 0.5, p.y + 0.5, COLORS[save.color], 46);
  crunch(0.35);
  vibrate(70);
  if (!save.practice) {
    music.stop();
    if (levelId === "endless") {
      const m = Math.floor(p.x);
      if (m > save.endlessBest) { save.endlessBest = m; newBest = `NEW BEST ${m} m!`; newBestAt = performance.now(); }
    } else {
      const pct = Math.floor(progress(p, lv));
      if (pct > (save.best[levelId] ?? 0)) { save.best[levelId] = pct; newBest = `NEW BEST ${pct}%!`; newBestAt = performance.now(); }
    }
    writeSave(save);
  }
}

function finish(): void {
  state = "done";
  music.stop();
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.15, 0.25), i * 110));
  vibrate(120);
  if (!save.practice && levelId !== "endless") {
    save.done[levelId] = true;
    save.best[levelId] = 100;
    writeSave(save);
  }
  const info = levelInfo();
  const nextIndex = LEVELS.findIndex((l) => l.id === levelId) + 1;
  $("done-name").textContent = info ? info.name : "Endless";
  $("done-stats").textContent = `${attempt} attempt${attempt === 1 ? "" : "s"} · ${p.jumps} jumps${save.practice ? " · practice" : ""}`;
  $("next").hidden = nextIndex >= LEVELS.length || !info;
  $("done").hidden = false;
}

function pause(leaving: boolean): void {
  if (state !== "play") return;
  state = "paused";
  music.stop();
  $("pause-title").textContent = leaving ? "Leave the game?" : "Paused";
  $("pause-sub").textContent = levelId === "endless" ? `${Math.floor(p.x)} m` : `${Math.floor(progress(p, lv))}%`;
  $("pause").hidden = false;
}

// --- input: hold anywhere to jump; buttons on top
canvas.addEventListener("pointerdown", (e) => {
  if (state !== "play") return;
  const w = canvas.clientWidth;
  if (inRect(menuButton(w), e.clientX, e.clientY)) return pause(false);
  if (inRect(homeButton(w), e.clientX, e.clientY)) return pause(true);
  if (save.practice && inRect(flagButton(), e.clientX, e.clientY)) {
    if (p.onGround || p.mode === "fly") { checkpoint = clonePlayer(p); blip(880, 0.1, 0.12); }
    return;
  }
  holds++;
});
const release = () => { holds = Math.max(0, holds - 1); };
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
window.addEventListener("keydown", (e) => { if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { keyHold = true; e.preventDefault(); } if (e.code === "Escape") pause(false); });
window.addEventListener("keyup", (e) => { if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") keyHold = false; });

$("resume").addEventListener("click", () => { $("pause").hidden = true; state = "play"; holds = 0; music.start(lv.bpm, 1); });
$("restart").addEventListener("click", () => { $("pause").hidden = true; attempt++; checkpoint = null; startAttempt(true); });
$("to-levels").addEventListener("click", showMenu);
$("done-levels").addEventListener("click", showMenu);
$("again").addEventListener("click", () => play(levelId));
$("next").addEventListener("click", () => { const i = LEVELS.findIndex((l) => l.id === levelId); play(LEVELS[i + 1].id); });
$("mute").addEventListener("click", () => { save.muted = !save.muted; music.setMuted(save.muted); writeSave(save); $("mute").textContent = save.muted ? "🔇" : "🔊"; });

// --- loop
let last = performance.now();
let acc = 0;
function frame(t: number): void {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  const upright = canvas.clientHeight > canvas.clientWidth;
  if (state === "play" && upright) { acc = 0; holds = 0; }
  else if (state === "play") {
    acc += dt;
    const hold = holds > 0 || keyHold;
    while (acc >= DT && state === "play") {
      step(p, lv, demo ? demoInputs[Math.floor(demoSteps++ / 8)] ?? false : hold);
      acc -= DT;
      if (p.dead) die();
      else if (p.done) finish();
    }
    if (state === "play" && p.onGround && p.mode === "cube") fx.trail(p, COLORS[save.color]);
    if (p.mode === "fly" && state === "play") fx.trail(p, "#ffffff");
  } else acc = 0;
  if (state === "dead" && performance.now() - deadAt > 650) { attempt++; startAttempt(false); }
  fx.update(dt);
  flash = Math.max(0, flash - dt * 3);

  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = canvas.width / w;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ins = safeInsets();
  const v = makeView(w, h, p.x, ins.top, ins.bottom);
  drawWorld(ctx, v, lv, p, music.beatPhase(), t, attempt);
  if (state !== "dead") drawPlayer(ctx, v, p, COLORS[save.color], save.face);
  drawParticles(ctx, v, fx);
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.35})`; ctx.fillRect(0, 0, w, h); }
  if (state !== "menu") drawHud(w, h);
  if (state === "play" && upright) drawRotateHint(w, h, t);
  requestAnimationFrame(frame);
}

/** Pulse Dash is played sideways: shown while the phone is upright (and the game waits). */
function drawRotateHint(w: number, h: number, t: number): void {
  ctx.fillStyle = "rgba(8,6,25,0.85)";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h * 0.42);
  ctx.rotate(-Math.PI / 2 * Math.min(1, ((t / 1200) % 2)));
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-28, -48, 56, 96, 10);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "900 24px system-ui, sans-serif";
  ctx.fillText("Turn your phone sideways", w / 2, h * 0.42 + 100);
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText("Pulse Dash is played in landscape", w / 2, h * 0.42 + 126);
}

function drawHud(w: number, h: number): void {
  const T = safeInsets().top;
  const wide = w > h;
  // progress bar (beside the buttons when sideways)
  const bw = wide ? Math.min(220, w * 0.26) : Math.min(260, w - 180);
  const bx = wide ? w / 2 + 40 : (w - bw) / 2;
  const by = wide ? 27 + T : 66 + T;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(bx, by, bw, 10);
  ctx.fillStyle = "#7CFC9A";
  const pct = progress(p, lv);
  ctx.fillRect(bx, by, (bw * pct) / 100, 10);
  ctx.fillStyle = "#fff";
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  const label = levelId === "endless" ? `${Math.floor(p.x)} m` : `${Math.floor(pct)}%`;
  if (wide) { ctx.textAlign = "left"; ctx.fillText(label, bx + bw + 10, by + 10); ctx.textAlign = "center"; }
  else ctx.fillText(label, w / 2, by + 28);
  if (save.practice) {
    ctx.fillStyle = "#ffd60a";
    if (wide) { ctx.textAlign = "right"; ctx.fillText("PRACTICE", w / 2 - 90, by + 10); ctx.textAlign = "center"; }
    else ctx.fillText("PRACTICE", w / 2, by + 46);
    const f = flagButton();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(f.x + f.w / 2, f.y + f.h / 2, f.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "28px system-ui, sans-serif";
    ctx.fillStyle = "#fff";
    ctx.fillText("🚩", f.x + f.w / 2, f.y + f.h / 2 + 10);
  }
  if (newBest && performance.now() - newBestAt < 1600) {
    ctx.font = "900 26px system-ui, sans-serif";
    ctx.fillStyle = "#ffd60a";
    ctx.fillText(newBest, w / 2, h * 0.3);
  }
  drawMenuButton(ctx, w);
  drawHomeButton(ctx, w);
}

showMenu();
requestAnimationFrame(frame);
registerServiceWorker("../");
lockOrientation("landscape");
