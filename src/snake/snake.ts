export interface Pt { x: number; y: number; }

export const START_MASS = 20;
export const SPEED = 2.6;
export const BOOST_SPEED = 4.8;
export const BOOST_COST = 0.07;
export const MIN_BOOST_MASS = 14;
const TURN = 0.075;

/** Thickness grows slowly with mass. */
export function snakeRadius(mass: number): number {
  return 7 + Math.sqrt(mass) * 0.9;
}

/** Number of body circles for a given mass (length grows with mass). */
export function segmentCount(mass: number): number {
  return Math.floor(8 + mass * 0.35);
}

export function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export interface SnakeStyle { name: string; color: string; stripe: string; }

export class Snake {
  alive = true;
  boosting = false;
  kills = 0;
  angle: number;
  target: number;
  points: Pt[];
  respawnAt = 0;
  thinkAt = 0;
  private boostTicks = 0;

  constructor(
    public readonly id: number,
    public style: SnakeStyle,
    public readonly isPlayer: boolean,
    public mass: number,
    x: number,
    y: number,
    angle: number,
  ) {
    this.angle = angle;
    this.target = angle;
    const n = segmentCount(mass);
    const gap = this.spacing;
    this.points = Array.from({ length: n }, (_, i) => ({
      x: x - Math.cos(angle) * gap * i,
      y: y - Math.sin(angle) * gap * i,
    }));
  }

  get radius(): number { return snakeRadius(this.mass); }
  get head(): Pt { return this.points[0]; }
  get spacing(): number { return this.radius * 0.35; }
  get score(): number { return Math.floor(this.mass); }

  grow(amount: number): void { this.mass += amount; }

  /** Moves one tick. `drop` receives pellets left behind while boosting. */
  step(drop: (x: number, y: number, value: number) => void): void {
    const diff = wrapAngle(this.target - this.angle);
    const maxTurn = TURN / (1 + this.radius / 50);
    this.angle = wrapAngle(this.angle + Math.max(-maxTurn, Math.min(maxTurn, diff)));

    const boosting = this.boosting && this.mass > MIN_BOOST_MASS;
    const speed = boosting ? BOOST_SPEED : SPEED;
    if (boosting) {
      this.mass -= BOOST_COST;
      if (++this.boostTicks % 8 === 0) {
        const tail = this.points[this.points.length - 1];
        drop(tail.x, tail.y, BOOST_COST * 8 * 0.8);
      }
    }

    const head = this.points[0];
    head.x += Math.cos(this.angle) * speed;
    head.y += Math.sin(this.angle) * speed;

    const gap = this.spacing;
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > gap) {
        b.x = a.x + (dx / d) * gap;
        b.y = a.y + (dy / d) * gap;
      }
    }

    const want = segmentCount(this.mass);
    while (this.points.length < want) {
      const t = this.points[this.points.length - 1];
      this.points.push({ x: t.x, y: t.y });
    }
    if (this.points.length > want) this.points.length = want;
  }
}
