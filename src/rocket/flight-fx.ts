/** An orange-and-white parachute above a falling first stage (top = y of the stage top). */
export function drawChute(ctx: CanvasRenderingContext2D, top: number): void {
  const cy = top - 60;
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const dx of [-36, -12, 12, 36]) { ctx.moveTo(0, top); ctx.lineTo(dx, cy); }
  ctx.stroke();
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k % 2 ? "#ffffff" : "#ff7b00";
    ctx.beginPath();
    ctx.moveTo(0, cy - 4);
    ctx.arc(0, cy, 40, Math.PI + (k * Math.PI) / 4, Math.PI + ((k + 1) * Math.PI) / 4);
    ctx.fill();
  }
}

/** White vapour cone around the rocket's nose when breaking the sound barrier; `a` fades 1 → 0. */
export function drawVapourCone(ctx: CanvasRenderingContext2D, x: number, top: number, a: number): void {
  ctx.fillStyle = `rgba(255,255,255,${0.55 * a})`;
  ctx.beginPath();
  ctx.moveTo(x, top + 10);
  ctx.quadraticCurveTo(x - 90 * (1.4 - a), top + 70, x - 70 * (1.6 - a), top + 120);
  ctx.lineTo(x + 70 * (1.6 - a), top + 120);
  ctx.quadraticCurveTo(x + 90 * (1.4 - a), top + 70, x, top + 10);
  ctx.fill();
}
