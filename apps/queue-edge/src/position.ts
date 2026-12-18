/**
 * Random position assignment for everyone who arrived before on-sale time (P0).
 * Deterministic per (userId, showId, showSeed) so refreshing never improves or hurts your spot.
 */

const textEncoder = new TextEncoder();

/** Compute a deterministic 32-bit random-looking rank score for a pre-sale arrival. */
export async function preSaleRankScore(userId: string, showId: string, showSeed: string): Promise<number> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(showSeed),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(`${showId}:${userId}`));
  const view = new DataView(sig);
  return view.getUint32(0, false);
}

/** Order pre-sale arrivals fairly by deterministic HMAC score; ties break lexicographically. */
export async function orderPreSaleQueue(userIds: string[], showId: string, showSeed: string): Promise<string[]> {
  const unique = [...new Set(userIds)];
  const scored = await Promise.all(
    unique.map(async (id) => ({ id, score: await preSaleRankScore(id, showId, showSeed) })),
  );
  scored.sort((a, b) => a.score - b.score || a.id.localeCompare(b.id));
  return scored.map((entry) => entry.id);
}

/** Estimated wait in whole seconds for `aheadOfYou` fans at `admitPerSecond`. */
export function estimateWaitSeconds(aheadOfYou: number, admitPerSecond: number): number {
  if (aheadOfYou <= 0) return 0;
  if (admitPerSecond <= 0) throw new Error('admitPerSecond must be positive');
  return Math.ceil(aheadOfYou / admitPerSecond);
}
