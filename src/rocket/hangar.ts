import { addPart, designStats, flightSpec, placedPart, problem, removePart, type Design, type Placed, type Toggle } from "./design";
import { formatKm, kmAt, nextDestination, reachedAt } from "./destinations";
import { partIcon } from "./draw-parts";
import { drawRocket, layout, placedKey, CORE_W, type Layout } from "./draw-rocket";
import { simulate } from "./flight";
import { drawBackdrop, drawDropTarget, drawGantry, drawStageBrackets } from "./hangar-art";
import { LEFT_PARTS, PARTS, RIGHT_PARTS, type PartId } from "./parts";
import type { Progress } from "./save";
import { anythingAffordable } from "./shop";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

interface Press { part: PartId; from: Placed | null; x0: number; y0: number; card: HTMLElement | null; pointer: number; touch: boolean; locked?: boolean; }
interface Drag extends Press { ghost: HTMLElement; target: number | null; over: boolean; }

export class Hangar {
  private canvas = $<HTMLCanvasElement>("build");
  private ctx = this.canvas.getContext("2d")!;
  private lay: Layout | null = null;
  private scale = 1;
  private cx = 0;
  private baseY = 0;
  private press: Press | null = null;
  private drag: Drag | null = null;
  private pop: { key: string; start: number } | null = null;
  private animating = false;
  private note: { text: string; kind: "ok" | "warn" } | null = null;
  private noteTimer = 0;

  constructor(private pr: Progress, private save: () => void, private openShop: () => void) {
    this.canvas.addEventListener("pointerdown", (e) => this.rocketDown(e));
    window.addEventListener("pointermove", (e) => this.move(e));
    window.addEventListener("pointerup", (e) => this.up(e));
    window.addEventListener("pointercancel", () => { this.press = null; this.endDrag(); });
    window.addEventListener("resize", () => this.draw());
  }

  get design(): Design { return this.pr.design; }

  render(): void {
    $("coins").textContent = String(this.pr.coins);
    this.renderColumn("col-left", "Engines & fuel", LEFT_PARTS);
    this.renderColumn("col-right", "Structure", RIGHT_PARTS);
    this.renderStats();
    this.draw();
    $("open-shop").innerHTML = `⚙️ Upgrades${anythingAffordable(this.pr) ? '<span class="dot"></span>' : ""}`;
  }

  private renderColumn(id: string, title: string, parts: PartId[]): void {
    const col = $(id);
    col.innerHTML = `<div class="col-title">${title}</div>`;
    for (const part of parts) {
      const def = PARTS[part];
      const locked = !this.pr.unlocked.includes(part);
      const card = document.createElement("div");
      card.className = `part${locked ? " locked" : ""}`;
      card.appendChild(partIcon(part));
      card.insertAdjacentHTML("beforeend", `<div>${def.short}</div>`);
      const lvl = locked ? `🪙 ${def.unlockCost}` : def.upgrade ? "★".repeat(this.pr.levels[def.upgrade]) : "";
      if (lvl) card.insertAdjacentHTML("beforeend", `<div class="lvl">${lvl}</div>`);
      card.addEventListener("pointerdown", (e) => {
        // Locked cards open Upgrades only on a real tap, so swiping over them still scrolls the column.
        this.press = { part, from: null, x0: e.clientX, y0: e.clientY, card, pointer: e.pointerId, touch: e.pointerType !== "mouse", locked };
      });
      col.appendChild(card);
    }
  }

  private renderStats(): void {
    const d = this.design;
    const spec = flightSpec(d, this.pr.levels);
    const st = designStats(spec);
    const issue = problem(d, spec);
    const lift = st.twr < 1.05 ? "bad" : st.twr < 1.3 ? "warn" : "good";
    let reach = "<b>—</b>";
    if (!issue) {
      const p = simulate(spec).maxP;
      const r = reachedAt(p);
      reach = `<b>${r ? `${r.emoji} ${capital(r.name)}` : "Low sky"}</b> <span class="k">${formatKm(kmAt(p))}</span>`;
    }
    const goal = nextDestination(this.pr.bestP);
    $("stats").innerHTML = `
      <div class="chips">
        <div class="chip"><span class="k">Lift</span><b class="${lift}">${st.twr.toFixed(2)}×</b></div>
        <div class="chip"><span class="k">Δv m/s</span><b>${st.dv}</b></div>
        <div class="chip"><span class="k">Mass</span><b>${st.mass.toFixed(1)}t</b></div>
        <div class="chip"><span class="k">Stages</span><b>${d.stages.length}/${this.pr.stages}</b></div>
      </div>
      <div class="reach"><span><span class="k">Can reach</span> ${reach}</span>
      <span class="goal">${goal ? `Goal: ${goal.emoji} ${capital(goal.name)}` : "🏆 Sun reached"}</span></div>`;
    const msg = $("msg");
    if (this.note) { msg.textContent = this.note.text; msg.className = `msg ${this.note.kind}`; }
    else if (issue) { msg.textContent = issue; msg.className = "msg warn"; }
    else { msg.textContent = "Drag parts from the sides onto the rocket"; msg.className = "msg"; }
    ($("launch") as HTMLButtonElement).disabled = !!issue;
  }

  draw(): void {
    const c = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    const t = performance.now();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const padY = h - 56;
    drawBackdrop(ctx, w, h, padY, t);
    const lay = layout(this.design);
    const tall = -lay.top + 12;
    const wide = CORE_W + 110;
    this.scale = Math.min(3, (padY - 56) / tall, w / wide);
    this.cx = w / 2 + 6;
    this.baseY = padY;
    drawGantry(ctx, this.cx + (CORE_W / 2 + 26) * this.scale, padY, Math.min(padY - 50, tall * this.scale + 10));
    const popT = this.pop ? (t - this.pop.start) / 280 : 1;
    this.lay = drawRocket(ctx, this.design, this.cx, this.baseY, this.scale, { pop: this.pop && popT < 1 ? { key: this.pop.key, t: popT } : null, t });
    drawStageBrackets(ctx, this.lay, this.cx, this.baseY, this.scale);
    const d = this.drag;
    if (d?.over && !d.from) {
      const cat = PARTS[d.part].category;
      const onStage = cat === "tank" || cat === "engine" || cat === "side";
      const label = onStage ? `Drop on Stage ${(d.target ?? 0) + 1}` : cat === "decoupler" ? "Add a stage on top" : `Add ${PARTS[d.part].name}`;
      drawDropTarget(ctx, this.lay, onStage ? d.target : null, this.cx, this.baseY, this.scale, label, t);
    }
  }

  /** Redraws every frame while something moves (drag glow, pop bounce). */
  private animate(): void {
    if (this.animating) return;
    this.animating = true;
    const loop = () => {
      this.draw();
      const popping = this.pop && performance.now() - this.pop.start < 300;
      if (this.drag || popping) requestAnimationFrame(loop);
      else { this.animating = false; this.draw(); }
    };
    requestAnimationFrame(loop);
  }

  private toRocket(x: number, y: number): { x: number; y: number; inside: boolean } {
    const r = this.canvas.getBoundingClientRect();
    const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    return { x: (x - r.left - this.cx) / this.scale, y: (y - r.top - this.baseY) / this.scale, inside };
  }

  /** The stage a part dropped at y (rocket units) belongs to. */
  private stageAt(y: number): number {
    let best = 0;
    let bestD = Infinity;
    for (const s of this.lay?.stageSpans ?? []) {
      const d = y < s.top ? s.top - y : y > s.bottom ? y - s.bottom : 0;
      if (d < bestD) { bestD = d; best = s.stage; }
    }
    return best;
  }

  private rocketDown(e: PointerEvent): void {
    if (!this.lay) return;
    const p = this.toRocket(e.clientX, e.clientY);
    const hit = [...this.lay.blocks].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) this.press = { part: placedPart(this.design, hit.placed), from: hit.placed, x0: e.clientX, y0: e.clientY, card: null, pointer: e.pointerId, touch: false };
  }

  private move(e: PointerEvent): void {
    const pr = this.press;
    if (pr && !this.drag && e.pointerId === pr.pointer) {
      const dx = e.clientX - pr.x0;
      const dy = e.clientY - pr.y0;
      if (Math.hypot(dx, dy) < 8) return;
      if (pr.locked) { this.press = null; return; }
      // In a column, a mostly vertical swipe scrolls the list instead of dragging.
      if (pr.card && pr.touch && Math.abs(dy) > Math.abs(dx) * 1.2) { this.press = null; return; }
      this.startDrag(pr, e);
    }
    const d = this.drag;
    if (!d) return;
    e.preventDefault();
    d.ghost.style.left = `${e.clientX}px`;
    d.ghost.style.top = `${e.clientY}px`;
    const p = this.toRocket(e.clientX, e.clientY);
    d.over = p.inside;
    d.target = p.inside ? this.stageAt(p.y) : null;
    if (d.from) $("bin").classList.toggle("hot", !p.inside || this.overBin(e));
  }

  private overBin(e: PointerEvent): boolean {
    const r = $("bin").getBoundingClientRect();
    return e.clientY >= r.top - 10 && e.clientX >= r.left && e.clientX <= r.right;
  }

  private startDrag(pr: Press, e: PointerEvent): void {
    const ghost = document.createElement("div");
    ghost.className = "ghost";
    ghost.appendChild(partIcon(pr.part, 48, 54));
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    document.body.appendChild(ghost);
    pr.card?.classList.add("dragging");
    if (pr.from) $("bin").classList.add("show");
    this.drag = { ...pr, ghost, target: null, over: false };
    this.press = null;
    this.animate();
  }

  private up(e: PointerEvent): void {
    const pr = this.press;
    this.press = null;
    if (pr && !this.drag) {
      if (pr.locked) this.openShop();
      else if (!pr.from) this.place(this.design, pr.part, this.smartStage(pr.part));
      return;
    }
    const d = this.drag;
    if (!d) return;
    const p = this.toRocket(e.clientX, e.clientY);
    const binned = d.from && (!p.inside || this.overBin(e));
    this.endDrag();
    if (d.from) {
      const without = removePart(this.design, d.from);
      if (binned || d.from.kind === "decoupler") return this.commit(without, null, { text: `${PARTS[d.part].name} removed`, kind: "ok" });
      if (d.from.kind === "tank" || d.from.kind === "engine" || d.from.kind === "side") return this.place(without, d.part, this.stageAt(p.y));
      return;
    }
    if (p.inside) this.place(this.design, d.part, this.stageAt(p.y));
  }

  private endDrag(): void {
    if (!this.drag) return;
    this.drag.ghost.remove();
    this.drag.card?.classList.remove("dragging");
    $("bin").classList.remove("show", "hot");
    this.drag = null;
    this.draw();
  }

  /** Where a tapped part goes: the first stage that needs it, else the top stage. */
  private smartStage(part: PartId): number {
    const st = this.design.stages;
    if (PARTS[part].category === "side") return Math.max(0, st.findIndex((s) => !s.side));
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
    if (!r.ok) return this.flash({ text: r.reason, kind: "warn" });
    const n = r.design;
    const cat = PARTS[part].category;
    const s = Math.max(0, Math.min(stage, n.stages.length - 1));
    const key: Placed =
      cat === "tank" ? { kind: "tank", stage: s, index: n.stages[s].tanks.length - 1 }
      : cat === "engine" ? { kind: "engine", stage: s }
      : cat === "decoupler" ? { kind: "decoupler", stage: n.stages.length - 2 }
      : cat === "side" ? { kind: "side", stage: s }
      : cat === "nose" ? { kind: "nose" } : cat === "boosters" ? { kind: "boosters" } : { kind: cat as Toggle };
    this.commit(n, placedKey(key), null);
  }

  private commit(design: Design, popKey: string | null, note: Hangar["note"]): void {
    this.pr.design = design;
    this.save();
    if (popKey) { this.pop = { key: popKey, start: performance.now() }; this.animate(); }
    if (note) this.flash(note);
    else this.render();
  }

  private flash(note: NonNullable<Hangar["note"]>): void {
    this.note = note;
    this.render();
    clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => { this.note = null; this.renderStats(); }, 1800);
  }
}

export function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
