export interface Destination {
  id: string;
  name: string;
  emoji: string;
  /** Position on the progress scale (altitude / 50 km below space, then a stylised scale). */
  p: number;
  km: number;
  /** Coins the first time you get there. */
  bonus: number;
  color: string;
  radius: number;
  /** How it is drawn in flight. */
  art?: "planet" | "ringed" | "banded" | "sun" | "belt" | "comets" | "twin" | "blackhole" | "galaxy" | "edge";
}

export const DESTINATIONS: Destination[] = [
  { id: "clouds", name: "the clouds", emoji: "☁️", p: 0.2, km: 10, bonus: 20, color: "#ffffff", radius: 0 },
  { id: "space", name: "space", emoji: "✨", p: 2, km: 100, bonus: 60, color: "#9ad1ff", radius: 0 },
  { id: "orbit", name: "orbit", emoji: "🛰️", p: 2.6, km: 400, bonus: 120, color: "#9ad1ff", radius: 0 },
  { id: "moon", name: "the Moon", emoji: "🌕", p: 4, km: 384_400, bonus: 300, color: "#cfd2d6", radius: 46 },
  { id: "venus", name: "Venus", emoji: "🟡", p: 5.2, km: 41_000_000, bonus: 600, color: "#e8c77a", radius: 60 },
  { id: "mars", name: "Mars", emoji: "🔴", p: 6.3, km: 78_000_000, bonus: 1000, color: "#d0603d", radius: 52 },
  { id: "jupiter", name: "Jupiter", emoji: "🟠", p: 7.5, km: 628_000_000, bonus: 2000, color: "#d9a066", radius: 110, art: "banded" },
  { id: "saturn", name: "Saturn", emoji: "🪐", p: 8.6, km: 1_280_000_000, bonus: 3500, color: "#e6cf8f", radius: 90, art: "ringed" },
  { id: "sun", name: "the Sun", emoji: "☀️", p: 10, km: 2_000_000_000, bonus: 6000, color: "#ffcc33", radius: 200, art: "sun" },
  { id: "uranus", name: "Uranus", emoji: "🩵", p: 11.2, km: 2_900_000_000, bonus: 4000, color: "#8fe3e8", radius: 75, art: "ringed" },
  { id: "neptune", name: "Neptune", emoji: "🔵", p: 12.4, km: 4_500_000_000, bonus: 5000, color: "#3f6fe0", radius: 72 },
  { id: "pluto", name: "Pluto", emoji: "🤍", p: 13.6, km: 6_000_000_000, bonus: 6000, color: "#d8c3a5", radius: 26 },
  { id: "kuiper", name: "the Kuiper belt", emoji: "🪨", p: 14.8, km: 8_000_000_000, bonus: 7000, color: "#9a8f84", radius: 60, art: "belt" },
  { id: "oort", name: "the Oort cloud", emoji: "☄️", p: 16.2, km: 7.5e12, bonus: 8000, color: "#bfe9ff", radius: 60, art: "comets" },
  { id: "alpha", name: "Alpha Centauri", emoji: "✴️", p: 17.8, km: 4.1e13, bonus: 9000, color: "#fff1b8", radius: 70, art: "twin" },
  { id: "blackhole", name: "a black hole", emoji: "🕳️", p: 20, km: 2.5e17, bonus: 10000, color: "#ff9a3c", radius: 90, art: "blackhole" },
  { id: "andromeda", name: "Andromeda galaxy", emoji: "🌌", p: 22.5, km: 2.4e19, bonus: 12000, color: "#c7b8ff", radius: 130, art: "galaxy" },
  { id: "edge", name: "the Edge of the universe", emoji: "🌈", p: 25, km: 4.4e23, bonus: 15000, color: "#ffffff", radius: 220, art: "edge" },
];

export const SPACE_P = 2;
export const SUN_HEAT_P = 9.5;
export const FINAL_P = 25;
export const LIGHT_YEAR_KM = 9.4607e12;

/** Kilometres shown for a progress value. */
export function kmAt(p: number): number {
  if (p <= SPACE_P) return Math.max(0, p * 50);
  const d = DESTINATIONS;
  for (let i = 1; i < d.length; i++) {
    if (p <= d[i].p) {
      const a = d[i - 1];
      const b = d[i];
      const t = (p - a.p) / (b.p - a.p);
      return 10 ** (Math.log10(a.km) + (Math.log10(b.km) - Math.log10(a.km)) * t);
    }
  }
  return d[d.length - 1].km;
}

export function formatKm(km: number): string {
  if (km < 1000) return `${km.toFixed(km < 10 ? 1 : 0)} km`;
  if (km < 1e6) return `${Math.round(km / 1000)}k km`;
  if (km < 1e9) return `${(km / 1e6).toFixed(1)}M km`;
  if (km < 1e12) return `${(km / 1e9).toFixed(2)}B km`;
  const ly = km / LIGHT_YEAR_KM;
  if (ly < 10) return `${ly.toFixed(2)} light-years`;
  if (ly < 1e6) return `${Math.round(ly).toLocaleString("en-US")} light-years`;
  if (ly < 1e9) return `${(ly / 1e6).toFixed(1)} million light-years`;
  return `${(ly / 1e9).toFixed(1)} billion light-years`;
}

/** The farthest destination reached at progress p (or null). */
export function reachedAt(p: number): Destination | null {
  let r: Destination | null = null;
  for (const d of DESTINATIONS) if (p >= d.p) r = d;
  return r;
}

export function nextDestination(p: number): Destination | null {
  return DESTINATIONS.find((d) => d.p > p) ?? null;
}

export interface Coins { distance: number; record: number; firsts: number; perfect: number; bonus: number; total: number; }

/** Coins for a run: distance pay, beating your record, first visits, perfect staging. */
export function runCoins(p: number, bestBefore: number, newlyVisited: Destination[], perfect: number, multiplier = 1): Coins {
  // Pay grows fast up to the Sun, then steadily (so the far tour stays a long-term goal).
  const distance = Math.round(15 * 1.55 ** Math.min(Math.max(0, p), 10) * (1 + Math.max(0, p - 10) * 0.6));
  const record = Math.round(30 * Math.max(0, p - bestBefore) * 1.5 ** (Math.min(p, 12) / 2));
  const firsts = newlyVisited.reduce((t, d) => t + d.bonus, 0);
  const perf = Math.round(perfect * 15 * (1 + p / 2));
  const total = Math.round((distance + record + firsts + perf) * multiplier);
  return { distance, record, firsts, perfect: perf, bonus: total - (distance + record + firsts + perf), total };
}
