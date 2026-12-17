import { Joystick } from "./joystick";
import { inRect, type Rect } from "./ui";

/**
 * Touch: an invisible joystick — touch anywhere and drag to steer; a second finger or the ⚡ button boosts.
 * Mouse: aim from the screen centre toward the cursor; hold a button to boost.
 */
export class Input {
  angle: number | null = null;
  /** How far the stick is pushed, 0..1 (1 for the mouse). */
  strength = 1;
  private stick = new Joystick();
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
    this.strength = 1;
    this.steerId = null;
    this.boostIds.clear();
    this.mouseDown = false;
  }

  private aim(e: PointerEvent): void {
    if (e.pointerType !== "mouse") {
      this.stick.move(e.clientX, e.clientY);
      if (this.stick.angle !== null) this.angle = this.stick.angle;
      this.strength = this.stick.strength;
      return;
    }
    this.strength = 1;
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
      this.stick.start(e.clientX, e.clientY);
      this.stick.angle = this.angle;
    }
  }

  private move(e: PointerEvent): void {
    if (e.pointerType === "mouse" || e.pointerId === this.steerId) this.aim(e);
  }

  private up(e: PointerEvent): void {
    if (e.pointerType === "mouse") this.mouseDown = false;
    if (e.pointerId === this.steerId) {
      this.steerId = null;
      this.strength = 1; // keep swimming the last way at normal speed
    }
    this.boostIds.delete(e.pointerId);
  }
}
