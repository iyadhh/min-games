/** An invisible floating joystick: the touch point is the centre, dragging sets the direction. */
export class Joystick {
  static readonly DEAD = 10;
  static readonly RADIUS = 60;
  ax = 0;
  ay = 0;
  angle: number | null = null;
  strength = 0;

  start(x: number, y: number): void {
    this.ax = x;
    this.ay = y;
    this.strength = 0;
  }

  /** Finger moved to (x, y). Keeps the last angle inside the dead zone. */
  move(x: number, y: number): void {
    let dx = x - this.ax;
    let dy = y - this.ay;
    const d = Math.hypot(dx, dy);
    if (d > Joystick.RADIUS) {
      // Drag the centre along behind the finger, so turning back is instant.
      this.ax = x - (dx / d) * Joystick.RADIUS;
      this.ay = y - (dy / d) * Joystick.RADIUS;
      dx = x - this.ax;
      dy = y - this.ay;
    }
    if (d > Joystick.DEAD) this.angle = Math.atan2(dy, dx);
    this.strength = Math.min(1, Math.max(0, (Math.min(d, Joystick.RADIUS) - Joystick.DEAD) / (Joystick.RADIUS - Joystick.DEAD)));
  }
}
