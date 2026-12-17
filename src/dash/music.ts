/** An original looping beat, synthesised live (kick, clap, hi-hat, bass, arpeggio). */
const PROGRESSIONS = [
  [0, -4, -7, -2],   // minor-ish: i  VI  III  VII
  [0, -3, -5, -7],
  [0, 5, -2, 3],
];

export class Music {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer = 0;
  private startAt = 0;
  private next16 = 0;
  private bpm = 128;
  private root = 45;
  private prog = PROGRESSIONS[0];

  /** Starts the beat from the first bar. */
  start(bpm: number, seed: number): void {
    this.stop();
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(ctx.destination);
    this.bpm = bpm;
    this.root = 43 + (seed % 5);
    this.prog = PROGRESSIONS[seed % PROGRESSIONS.length];
    this.startAt = ctx.currentTime + 0.05;
    this.next16 = 0;
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  stop(): void {
    clearInterval(this.timer);
    if (this.master && this.ctx) {
      const m = this.master;
      m.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      setTimeout(() => m.disconnect(), 200);
    }
    this.master = null;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  /** 0..1 position inside the current beat (for pulsing visuals). */
  beatPhase(): number {
    if (!this.ctx || !this.master) return 0;
    const beats = ((this.ctx.currentTime - this.startAt) * this.bpm) / 60;
    return beats > 0 ? beats % 1 : 0;
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const sixteenth = 60 / this.bpm / 4;
    while (this.startAt + this.next16 * sixteenth < ctx.currentTime + 0.12) {
      this.play(this.next16, this.startAt + this.next16 * sixteenth, sixteenth);
      this.next16++;
    }
  }

  private play(n: number, t: number, len: number): void {
    const s = n % 16;
    const bar = Math.floor(n / 16);
    const chord = this.prog[bar % 4];
    if (s % 4 === 0) this.kick(t);
    if (s === 4 || s === 12) this.noise(t, 0.12, 1400, 0.35);
    if (s % 2 === 1) this.noise(t, 0.03, 7000, 0.12);
    if (s % 2 === 0) this.tone(t, this.root + chord + (s % 8 === 6 ? 12 : 0), len * 1.6, "sawtooth", 0.11, 900);
    if (bar % 8 >= 2) {
      const arp = [0, 7, 12, 15, 12, 7, 3, 7];
      this.tone(t, this.root + 24 + chord + arp[s % 8], len * 0.9, "square", 0.045, 3000);
    }
  }

  private kick(t: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.26);
  }

  private noise(t: number, dur: number, freq: number, vol: number): void {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    f.type = "highpass";
    f.frequency.value = freq;
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
  }

  private tone(t: number, midi: number, dur: number, type: OscillatorType, vol: number, cutoff: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    f.type = "lowpass";
    f.frequency.value = cutoff;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f).connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}
