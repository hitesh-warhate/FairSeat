/** Redis key layout for the waiting room. */
export const queueKeys = {
  /** ZSET member=userId, score=position. Early arrivals get a random score in [0, EARLY_SPAN). */
  positions: (showId: string) => `q:${showId}:pos`,
};

/** Everyone who arrives before on-sale is placed randomly inside this range… */
export const EARLY_SPAN = 1_000_000_000;
/** …and anyone arriving after on-sale is placed behind them, in arrival order. */
export const lateScore = (msAfterOpen: number) => EARLY_SPAN + msAfterOpen;
