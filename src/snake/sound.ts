let audio: AudioContext | null = null;

/** Short synthesised blip; `freq` sets the pitch. */
export function blip(freq: number, volume = 0.15, length = 0.12): void {
  try {
    audio ??= new AudioContext();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.8, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  } catch {
    /* audio unavailable */
  }
}

export function vibrate(ms: number): void {
  if ("vibrate" in navigator) navigator.vibrate(ms);
}
