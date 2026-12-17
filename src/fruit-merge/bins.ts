/** Bins you hold at the start of every game. */
export const START_BINS = 1;
/** You can never hold more than this many bins. */
export const MAX_BINS = 3;

/** Score needed for the k-th earned bin (k = 0, 1, 2…): 300, 750, 1350, 2100, 3000… */
export function binThreshold(k: number): number {
  return 300 * (k + 1) + 75 * k * (k + 1);
}

/** The bin tool: throws one fruit away. Limited, earned by reaching scores. */
export class Bins {
  count = START_BINS;
  /** How many score thresholds have been passed this game. */
  earned = 0;

  get nextAt(): number {
    return binThreshold(this.earned);
  }

  /** Score where the current progress bar starts. */
  get prevAt(): number {
    return this.earned === 0 ? 0 : binThreshold(this.earned - 1);
  }

  /** Progress 0..1 toward the next bin. */
  progress(score: number): number {
    return Math.max(0, Math.min(1, (score - this.prevAt) / (this.nextAt - this.prevAt)));
  }

  /** Call after the score changes; returns how many bins were just earned. */
  update(score: number): number {
    let got = 0;
    while (score >= this.nextAt) {
      this.earned++;
      if (this.count < MAX_BINS) {
        this.count++;
        got++;
      }
    }
    return got;
  }

  /** Spends a bin; false when there is none. */
  use(): boolean {
    if (this.count <= 0) return false;
    this.count--;
    return true;
  }
}
