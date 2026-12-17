import { addPart, designStats, flightSpec, placedPart, problem, removePart, type Design, type Placed } from "./design";
import { formatKm, kmAt, nextDestination, reachedAt } from "./destinations";
import { drawPart, drawRocket, layout, CORE_W, type Layout } from "./draw-rocket";
import { simulate } from "./flight";
import { PART_ORDER, PARTS, type PartId } from "./parts";
import type { Progress } from "./save";
import { anythingAffordable } from "./shop";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** A small canvas with a part drawn in it (tray cards, shop rows, drag ghost). */
export function partIcon(part: PartId, w = 34, h = 40): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  c.width = w * dpr;
  c.height = h * dpr;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const box: Partial<Record<PartId, [number, number]>> = { nose: [22, 30], fins: [34, 26], boosters: [34, 38], decoupler: [30, 8], shield: [30, 9], tankS: [22, 22], tankM: [22, 32], tankL: [22, 40] };
  const [bw, bh] = box[part] ?? [24, 30];
  drawPart(ctx, part, (w - bw) / 2, (h - bh) / 2, bw, bh, 0);
  return c;
}

interface Drag { part: PartId; from: Placed | null; ghost: HTMLElement; x0: number; y0: number; moved: boolean; target: number | null; overRocket: boolean; }

export class Hangar {
  private canvas = $<HTMLCanvasElement>("build");
  private ctx = this.canvas.getContext("2d")!;
  private lay: Layout | null = null;
  private scale = 1;
  private cx = 0;
  private baseY = 0;
  private drag: Drag | null = null;
  private note = "";

  constructor(private pr: Progress, private save: () => void, private openShop: () => void) {
    this.canvas.addEventListener("pointerdown", (e) => this.rocketDown(e));
    window.addEventListener("pointermove", (e) => this.move(e));
    window.addEventListener("pointerup", (e) => this.up(e));
    window.addEventListener("pointercancel", () => this.cancel());
    window.addEventListener("resize", () => this.draw());
  }

  get design(): Design { return this.pr.design; }

  render(): void {
    $("coins").textContent = String(this.pr.coins);
    this.renderTray();
    this.renderStats();
    this.draw();
    const dot = $("open-shop");
    dot.innerHTML = `🛒 Upgrades${anythingAffordable(this.pr) ? '<span class="dot"></span>' : ""}`;
  }

  private renderTray(): void {
    const tray = $("tray");
    tray.innerHTML = "";
    for (const id of PART_ORDER) {
      const def = PARTS[id];
      const card = document.createElement("div");
      const locked = !this.pr.unlocked.includes(id);
      card.className = `part${locked ? " locked" : ""}`;
      card.appendChild(partIcon(id));
      const name = document.createElement("div");
      name.textContent = def.name.replace(" engine", "").replace(" tank", "");
      card.appendChild(name);
      if (def.upgrade && !locked) {
        const lvl = document.createElement("div");
        lvl.className = "lvl";
        lvl.textContent = "★".repeat(this.pr.levels[def.upgrade]);
        card.appendChild(lvl);
      }
      card.addEventListener("pointerdown", (e) => {
        if (locked) { this.openShop(); return; }
        this.startDrag(e, id, null);
      });
      tray.appendChild(card);
    }
  }

  private renderStats(): void {
    const d = this.design;
    const spec = flightSpec(d, this.pr.levels);
    const st = designStats(spec);
    const issue = problem(d, spec);
    const twrClass = st.twr < 1.05 ? "bad" : st.twr < 1.3 ? "warn" : "good";
    let reach = "—";
    if (!issue) {
      const p = simulate(spec).maxP;
      const r = reachedAt(p);
      reach = `${r ? r.emoji + " " + capital(r.name) : "Low sky"}<span class="k"> · ${formatKm(kmAt(p))}</span>`;
    }
    const best = reachedAt(this.pr.bestP);
    const goal = nextDestination(this.pr.bestP);
    $("stats").innerHTML = `
      <div class="row"><span class="k">Mass</span><span class="v">${st.mass.toFixed(1)} t</span></div>
      <div class="row"><span class="k">Thrust</span><span class="v">${Math.round(st.thrust)} kN</span></div>
      <div class="row"><span class="k">Lift power</span><span class="v ${twrClass}">${st.twr.toFixed(2)}×</span></div>
      <div class="row"><span class="k">Δv</span><span class="v">${st.dv} m/s</span></div>
      <div class="row"><span class="k">Stages</span><span class="v">${d.stages.length} / ${this.pr.stages}</span></div>
      <div class="reach"><span class="k">This rocket can reach</span><b>${reach}</b></div>
      <div class="row"><span class="k">Best</span><span class="v">${best ? best.emoji + " " + capital(best.name) : "—"}</span></div>
      ${goal ? `<div class="goal">Next goal: ${goal.emoji} ${capital(goal.name)}</div>` : '<div class="goal">You reached the Sun! 🏆</div>'}`;
    $("msg").textContent = this.note || issue || "Drag parts onto the rocket · drag a part off to remove it";
    $("msg").className = this.note || issue ? "msg" : "msg k";
    ($("launch") as HTMLButtonElement).disabled = !!issue;
  }

  draw(): void {
    const c = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const lay = layout(this.design);
    const tall = -lay.top + 10;
    this.scale = Math.min(2.4, (h * 0.7) / tall, (w * 0.8) / (CORE_W + 50));
    this.cx = w / 2;
    this.baseY = h * 0.75;
    ctx.fillStyle = "#4a4f66";
    ctx.fillRect(this.cx - 50, this.baseY, 100, 6);
    this.lay = drawRocket(ctx, this.design, this.cx, this.baseY, this.scale, { highlight: this.drag?.overRocket ? this.drag.target : null });
  }

  private toRocket(e: PointerEvent): { x: number; y: number; inside: boolean } {
    const r = this.canvas.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    return { x: (e.clientX - r.left - this.cx) / this.scale, y: (e.clientY - r.top - this.baseY) / this.scale, inside };
  }

  /** The stage a part dropped at y (rocket units) belongs to. */
  private stageAt(y: number): number {
    const spans = this.lay?.stageSpans ?? [];
    let best = 0;
    let bestD = Infinity;
    for (const s of spans) {
      const d = y < s.top ? s.top - y : y > s.bottom ? y - s.bottom : 0;
      if (d < bestD) { bestD = d; best = s.stage; }
    }
    return best;
  }

  private rocketDown(e: PointerEvent): void {
    if (!this.lay) return;
    const p = this.toRocket(e);
    const hit = [...this.lay.blocks].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) this.startDrag(e, placedPart(this.design, hit.placed), hit.placed);
  }

  private startDrag(e: PointerEvent, part: PartId, from: Placed | null): void {
    e.preventDefault();
    const ghost = document.createElement("div");
    ghost.className = "ghost";
    ghost.appendChild(partIcon(part, 44, 52));
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    ghost.hidden = true;
    document.body.appendChild(ghost);
    this.drag = { part, from, ghost, x0: e.clientX, y0: e.clientY, moved: false, target: null, overRocket: false };
  }

  private move(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8) { d.moved = true; d.ghost.hidden = false; }
    d.ghost.style.left = `${e.clientX}px`;
    d.ghost.style.top = `${e.clientY}px`;
    const p = this.toRocket(e);
    d.overRocket = p.inside;
    const cat = PARTS[d.part].category;
    d.target = p.inside && (cat === "tank" || cat === "engine") ? this.stageAt(p.y) : null;
    this.draw();
  }

  private up(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    this.cancel();
    let design = this.design;
    const p = this.toRocket(e);
    if (!d.moved) {
      if (d.from) return; // a tap on the rocket does nothing
      this.place(design, d.part, this.smartStage(d.part));
      return;
    }
    if (d.from) {
      design = removePart(design, d.from);
      if (!p.inside || d.from.kind === "decoupler" || d.from.kind === "nose") {
        this.commit(design, `${PARTS[d.part].name} removed`);
        return;
      }
    }
    if (!p.inside) return;
    this.place(design, d.part, this.stageAt(p.y));
  }

  /** Where a tapped part goes: the first stage that needs it, else the top stage. */
  private smartStage(part: PartId): number {
    const st = this.design.stages;
    if (PARTS[part].category === "engine") {
      const i = st.findIndex((s) => !s.engine);
      return i >= 0 ? i : st.length - 1;
    }
    const empty = st.findIndex((s) => s.tanks.length === 0);
    if (empty >= 0) return empty;
    for (let i = st.length - 1; i >= 0; i--) if (st[i].tanks.length < 3) return i;
    return st.length - 1;
  }

  private place(design: Design, part: PartId, stage: number): void {
    const r = addPart(design, part, stage, this.pr.stages);
    if (r.ok) this.commit(r.design, "");
    else { this.note = r.reason; this.render(); this.note = ""; }
  }

  private commit(design: Design, note: string): void {
    this.pr.design = design;
    this.save();
    this.note = note;
    this.render();
    this.note = "";
  }

  private cancel(): void {
    this.drag?.ghost.remove();
    this.drag = null;
    this.draw();
  }
}

export function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
