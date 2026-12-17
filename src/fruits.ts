export interface Fruit {
  name: string;
  radius: number;
  color: string;
  dark: string;
  points: number;
}

/** Tiers from smallest to biggest. Two of the same tier merge into the next one. */
export const FRUITS: Fruit[] = [
  { name: "cherry", radius: 14, color: "#e8344e", dark: "#a5172d", points: 1 },
  { name: "strawberry", radius: 19, color: "#ff5c6c", dark: "#c22a3c", points: 3 },
  { name: "grape", radius: 25, color: "#9b5de5", dark: "#6430a8", points: 6 },
  { name: "lime", radius: 31, color: "#8ac926", dark: "#5a8a12", points: 10 },
  { name: "orange", radius: 38, color: "#ff9f1c", dark: "#c46d00", points: 15 },
  { name: "apple", radius: 46, color: "#ef233c", dark: "#a1101f", points: 21 },
  { name: "pear", radius: 54, color: "#d4e157", dark: "#8f9a1e", points: 28 },
  { name: "peach", radius: 63, color: "#ffb4a2", dark: "#d97a64", points: 36 },
  { name: "pineapple", radius: 73, color: "#ffd166", dark: "#c99418", points: 45 },
  { name: "melon", radius: 85, color: "#b5e48c", dark: "#6fa53f", points: 55 },
  { name: "watermelon", radius: 100, color: "#2d9d5a", dark: "#18603a", points: 66 },
];

export const LAST_TIER = FRUITS.length - 1;
/** Only the smallest tiers are ever dropped. */
export const DROPPABLE_TIERS = 5;

/** The tier two merging fruits become, or null when two watermelons pop. */
export function mergedTier(tier: number): number | null {
  return tier >= LAST_TIER ? null : tier + 1;
}

export function randomDropTier(rand: () => number = Math.random): number {
  return Math.floor(rand() * DROPPABLE_TIERS);
}
