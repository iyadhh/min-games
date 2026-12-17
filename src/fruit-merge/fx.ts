import { FRUITS } from "./fruits";

export interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; color: string; size: number;
}
export interface Popup { x: number; y: number; text: string; life: number; }

export class Effects {
  particles: Particle[] = [];
  popups: Popup[] = [];
  shake = 0;
  private audio: AudioContext | null = null;
  muted = localGet("muted") === "1";

  burst(x: number, y: number, tier: number): void {
    const f = FRUITS[Math.min(tier, FRUITS.length - 1)];
    const n = 10 + tier * 2;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1.5 + Math.random() * (2 + tier * 0.4);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 1,
        color: Math.random() < 0.5 ? f.color : "#fff", size: 2 + Math.random() * 3 });
    }
    this.shake = Math.min(12, 2 + tier * 1.2);
  }

  popup(x: number, y: number, text: string): void {
    this.popups.push({ x, y, text, life: 1 });
  }

  step(): void {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life -= 0.025;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) { p.y -= 0.8; p.life -= 0.015; }
    this.popups = this.popups.filter((p) => p.life > 0);
    this.shake *= 0.85;
  }

  vibrate(ms: number): void {
    if (!this.muted && "vibrate" in navigator) navigator.vibrate(ms);
  }

  /** Short synthesised "pop"; bigger fruits sound lower. */
  pop(tier: number): void {
    if (this.muted) return;
    try {
      this.audio ??= new AudioContext();
      const ctx = this.audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const f0 = 900 - tier * 60;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + 0.15);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    } catch {
      /* audio unavailable */
    }
  }

  toggleMute(): void {
    this.muted = !this.muted;
    localSet("muted", this.muted ? "1" : "0");
  }
}

export function localGet(key: string): string | null {
  try { return localStorage.getItem(`fm.${key}`); } catch { return null; }
}
export function localSet(key: string, value: string): void {
  try { localStorage.setItem(`fm.${key}`, value); } catch { /* storage blocked */ }
}
