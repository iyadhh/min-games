import { inRect, type Rect } from "./ui";

/** One finger steers (toward the finger from the screen centre); a second finger or the ⚡ button boosts. */
export class Input {
  angle: number | null = null;
  private steerId: number | null = null;
  private boostIds = new Set<number>();
  private mouseDown = false;
  onTap: (x: number, y: number) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private boostRect: (w: number, h: number) => Rect) {
    canvas.addEventListener("pointerdown", (e) => this.down(e));
    canvas.addEventListener("pointermove", (e) => this.move(e));
    canvas.addEventListener("pointerup", (e) => this.up(e));
    canvas.addEventListener("pointercancel", (e) => this.up(e));
  }

  get boost(): boolean {
    return this.boostIds.size > 0 || this.mouseDown;
  }

  reset(): void {
    this.angle = null;
    this.steerId = null;
    this.boostIds.clear();
    this.mouseDown = false;
  }

  private aim(e: PointerEvent): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const dx = e.clientX - w / 2;
    const dy = e.clientY - h / 2;
    if (dx * dx + dy * dy > 64) this.angle = Math.atan2(dy, dx);
  }

  private down(e: PointerEvent): void {
    this.onTap(e.clientX, e.clientY);
    if (e.pointerType === "mouse") {
      this.mouseDown = true;
      return;
    }
    this.canvas.setPointerCapture(e.pointerId);
    const onButton = inRect(this.boostRect(this.canvas.clientWidth, this.canvas.clientHeight), e.clientX, e.clientY);
    if (onButton || this.steerId !== null) this.boostIds.add(e.pointerId);
    else {
      this.steerId = e.pointerId;
      this.aim(e);
    }
  }

  private move(e: PointerEvent): void {
    if (e.pointerType === "mouse" || e.pointerId === this.steerId) this.aim(e);
  }

  private up(e: PointerEvent): void {
    if (e.pointerType === "mouse") this.mouseDown = false;
    if (e.pointerId === this.steerId) this.steerId = null;
    this.boostIds.delete(e.pointerId);
  }
}
