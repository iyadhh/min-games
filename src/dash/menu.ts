import { buildLevel, LEVELS } from "./levels";
import { newPlayer } from "./physics";
import { COLORS, drawPlayer, FACES, makeView } from "./render";
import type { DashSave } from "./save";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function cubeIcon(color: string, face: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  c.width = c.height = 38 * dpr;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const lv = buildLevel(LEVELS[0]);
  const p = newPlayer(lv);
  const v = { ...makeView(38, 38, 0), T: 30, floorY: 34, camX: -0.13 };
  drawPlayer(ctx, v, p, color, face);
  return c;
}

/** Fills the level list and cube picker. `play(id)` starts a level ("endless" for Endless). */
export function renderMenu(s: DashSave, play: (id: string) => void, changed: () => void): void {
  const list = $("levels");
  list.innerHTML = "";
  const cards = [...LEVELS.map((l, i) => ({ id: l.id, n: String(i + 1), name: l.name, stars: "★".repeat(l.stars) + "☆".repeat(5 - l.stars), hue: l.hue, locked: i > 0 && !s.done[LEVELS[i - 1].id] })),
    { id: "endless", n: "∞", name: "Endless", stars: "random every time", hue: 30, locked: !s.done[LEVELS[0].id] }];
  for (const c of cards) {
    const b = document.createElement("button");
    b.className = "lvl";
    b.disabled = c.locked;
    b.style.setProperty("--c1", `hsl(${c.hue},70%,38%)`);
    b.style.setProperty("--c2", `hsl(${(c.hue + 40) % 360},80%,28%)`);
    const best = c.id === "endless" ? s.endlessBest : Math.floor(s.best[c.id] ?? 0);
    const meta = c.locked ? "🔒 Finish the level before" : c.id === "endless" ? `Best ${best} m` : s.done[c.id] ? `${c.stars} · Done ✓` : `${c.stars} · Best ${best}%`;
    b.innerHTML = `<div class="n">${c.n}</div><div class="info"><div class="name">${c.name}</div><div class="meta">${meta}</div>${c.id !== "endless" ? `<div class="bar"><i style="width:${s.done[c.id] ? 100 : best}%"></i></div>` : ""}</div>`;
    b.addEventListener("click", () => play(c.id));
    list.appendChild(b);
  }
  const practice = $<HTMLInputElement>("practice");
  practice.checked = s.practice;
  practice.onchange = () => { s.practice = practice.checked; changed(); };
  $("mute").textContent = s.muted ? "🔇" : "🔊";

  const colors = $("colors");
  colors.innerHTML = "";
  COLORS.forEach((col, i) => {
    const b = document.createElement("button");
    b.className = i === s.color ? "on" : "";
    b.appendChild(cubeIcon(col, s.face));
    b.addEventListener("click", () => { s.color = i; changed(); renderMenu(s, play, changed); });
    colors.appendChild(b);
  });
  const faces = $("faces");
  faces.innerHTML = "";
  for (let f = 0; f < FACES; f++) {
    const b = document.createElement("button");
    b.className = f === s.face ? "on" : "";
    b.appendChild(cubeIcon(COLORS[s.color], f));
    b.addEventListener("click", () => { s.face = f; changed(); renderMenu(s, play, changed); });
    faces.appendChild(b);
  }
}
