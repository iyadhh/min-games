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

/** Short noisy "chomp". */
export function crunch(volume = 0.2): void {
  try {
    audio ??= new AudioContext();
    const len = Math.floor(audio.sampleRate * 0.08);
    const buf = audio.createBuffer(1, len, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    filter.type = "lowpass";
    filter.frequency.value = 1800;
    gain.gain.value = volume;
    src.buffer = buf;
    src.connect(filter).connect(gain).connect(audio.destination);
    src.start();
  } catch {
    /* audio unavailable */
  }
}
