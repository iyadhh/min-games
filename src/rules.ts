import { FRUITS, LAST_TIER } from "./fruits";

/** A chain merge within this many ms of the last one grows the combo. */
export const COMBO_WINDOW_MS = 900;
/** A fruit must stay above the danger line this long to end the game. */
export const DANGER_MS = 2000;
export const WATERMELON_BONUS = 200;

export class Score {
  value = 0;
  combo = 0;
  private lastMergeAt = -Infinity;

  /** Records a merge of two fruits of `tier`; returns the points earned. */
  merge(tier: number, now: number): number {
    this.combo = now - this.lastMergeAt <= COMBO_WINDOW_MS ? this.combo + 1 : 1;
    this.lastMergeAt = now;
    const base = tier >= LAST_TIER ? WATERMELON_BONUS : FRUITS[tier + 1].points;
    const earned = base * Math.min(this.combo, 5);
    this.value += earned;
    return earned;
  }
}

/** Tracks how long the pile has been over the danger line. */
export class DangerTimer {
  private since: number | null = null;

  /** Returns 0..1 warning level; 1 means game over. */
  update(overLine: boolean, now: number): number {
    if (!overLine) {
      this.since = null;
      return 0;
    }
    this.since ??= now;
    return Math.min(1, (now - this.since) / DANGER_MS);
  }

  reset(): void {
    this.since = null;
  }
}
