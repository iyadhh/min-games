import { lockOrientation } from "../shared/orientation";
import { registerServiceWorker } from "../shared/pwa";
import { blip, crunch, vibrate } from "../shared/sound";
import { formatKm, kmAt, reachedAt, runCoins } from "./destinations";
import { FlightScene } from "./flight-view";
import { Hangar } from "./hangar";
import { loadProgress, saveProgress } from "./save";
import { renderShop } from "./shop";
import { PARACHUTE_BONUS, SCANNER_BONUS } from "./parts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const pr = loadProgress();
const save = () => saveProgress(pr);
const flightCanvas = $<HTMLCanvasElement>("flight");
const fctx = flightCanvas.getContext("2d")!;
let scene: FlightScene | null = null;
let resultsShown = false;

function show(id: "hangar" | "shop" | "flight"): void {
  for (const s of ["hangar", "shop", "flight"]) $(s).hidden = s !== id;
  $("results").hidden = true;
}

const hangar = new Hangar(pr, save, () => openShopScreen());

function shopChanged(): void { save(); blip(700, 0.12, 0.15); vibrate(15); renderShop(pr, shopChanged); }
function openShopScreen(): void { show("shop"); renderShop(pr, shopChanged); }

$("open-shop").addEventListener("click", openShopScreen);
$("close-shop").addEventListener("click", () => { show("hangar"); hangar.render(); });
$("launch").addEventListener("click", launch);

function launch(): void {
  show("flight");
  resultsShown = false;
  const w = flightCanvas.clientWidth;
  const h = flightCanvas.clientHeight;
  const dpr = window.devicePixelRatio || 1;
  flightCanvas.width = Math.round(w * dpr);
  flightCanvas.height = Math.round(h * dpr);
  scene = new FlightScene(pr.design, pr.levels, pr.visited, w, h);
  scene.onStage = (r) => { crunch(0.3); vibrate(r === "perfect" ? 60 : 30); if (r === "perfect") blip(900, 0.12, 0.2); };
  scene.onBoom = () => { crunch(0.4); vibrate(80); };
  scene.onWarp = () => { blip(300, 0.2, 0.6); setTimeout(() => blip(1200, 0.15, 0.4), 120); vibrate(150); };
  scene.onReach = (_d, first) => { blip(first ? 660 : 520, 0.15, 0.3); vibrate(first ? 80 : 20); };
  [0, 1000, 2000].forEach((ms, i) => setTimeout(() => blip(i === 2 ? 880 : 440, 0.12, 0.15), ms + 200));
  setTimeout(() => { crunch(0.35); vibrate(120); }, 3200);
}

flightCanvas.addEventListener("pointerdown", (e) => scene?.tap(e.clientX, e.clientY));

function finish(s: FlightScene): void {
  const f = s.flight;
  const bestBefore = pr.bestP;
  const fresh = f.reached.filter((d) => !pr.visited.includes(d.id));
  const coins = runCoins(f.maxP, bestBefore, fresh, f.perfect, (f.spec.scanner ? SCANNER_BONUS : 1) * (f.spec.parachute ? PARACHUTE_BONUS : 1));
  pr.coins += coins.total;
  pr.bestP = Math.max(pr.bestP, f.maxP);
  pr.visited.push(...fresh.map((d) => d.id));
  pr.runs++;
  save();
  const far = reachedAt(f.maxP);
  const title = f.endReason === "edge" ? "🌈 You reached the Edge of the universe!" : f.endReason === "burned" ? "🔥 Too hot! Burned up near the Sun" : far ? `${far.emoji} Reached ${far.name}` : "💨 Not quite the clouds";
  const tip = f.endReason === "burned" ? "Unlock the heat shield in Upgrades." : f.endReason === "edge" ? "You finished the Grand Tour! 🏆" : tipFor(f.maxP);
  const line = (k: string, v: number) => (v > 0 ? `<div><span>${k}</span><b>+${v}</b></div>` : "");
  $("results-card").innerHTML = `
    <h2>${title}</h2>
    <div class="big">${formatKm(kmAt(f.maxP))}</div>
    <div class="badges">
      ${f.maxP > bestBefore + 0.001 ? '<span class="badge">NEW RECORD!</span>' : ""}
      ${fresh.filter((d) => d.p > 0.2).map((d) => `<span class="badge">${d.emoji} ${d.name.replace(/^the |^a /, "")}</span>`).join("")}
    </div>
    ${fresh.length ? `<div class="k" style="font-size:12px">${fresh.length === 1 ? "First visit!" : `${fresh.length} first visits!`}</div>` : ""}
    <div class="lines">
      ${line("Distance", coins.distance)}
      ${line("New record bonus", coins.record)}
      ${line("First visits", coins.firsts)}
      ${line(`Perfect staging ×${f.perfect}`, coins.perfect)}
      ${line("Scanner & parachute bonus", coins.bonus)}
      <div class="total"><span>Coins</span><span>🪙 +${coins.total}</span></div>
    </div>
    <div class="k" style="font-size:13px">${tip}</div>
    <div class="btns">
      <button class="btn primary" id="r-hangar">🔧 Build &amp; upgrade</button>
      <button class="btn secondary" id="r-again">🚀 Launch again</button>
      <a class="btn secondary home-link" href="../">🏠 Games</a>
    </div>`;
  $("results").hidden = false;
  $("r-hangar").addEventListener("click", () => { scene = null; show("hangar"); hangar.render(); });
  $("r-again").addEventListener("click", launch);
  blip(coins.total > 300 ? 880 : 660, 0.15, 0.3);
}

function tipFor(p: number): string {
  if (p < 2) return "Tip: more fuel or a stronger engine gets you to space.";
  if (p < 4) return "Tip: stack stages (unlock Stage 2) — dropping empty tanks makes you faster.";
  if (p < 6.3) return "Tip: tap STAGE right when the fuel runs out for a perfect bonus.";
  if (p < 9.5) return "Tip: Nova engines are weak in the air but amazing in space — use them on top stages.";
  if (p < 13) return "Tip: Plasma and Ion engines on the top stages take you past the planets.";
  if (p < 17) return "Tip: Side tanks and the Giga tank carry huge fuel — the Titan engine lifts them.";
  return "Tip: Fusion drives and the Warp core reach the stars and galaxies.";
}

let last = performance.now();
function frame(t: number): void {
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  if (scene && !$("flight").hidden) {
    scene.update(dt);
    const dpr = flightCanvas.width / flightCanvas.clientWidth;
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.render(fctx, t);
    if (scene.flight.done && scene.doneFor > 1.3 && !resultsShown) {
      resultsShown = true;
      finish(scene);
    }
  }
  requestAnimationFrame(frame);
}

show("hangar");
hangar.render();
requestAnimationFrame(frame);
registerServiceWorker("../");
lockOrientation("portrait");
