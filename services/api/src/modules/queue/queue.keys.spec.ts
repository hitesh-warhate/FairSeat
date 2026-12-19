import { describe, expect, it } from 'vitest';
import { EARLY_SPAN, lateScore, queueKeys } from './queue.keys';

describe('queue.keys', () => {
  it('places post-sale arrivals strictly behind the pre-sale random span in arrival order', () => {
    expect(queueKeys.positions('s1')).toBe('q:s1:pos');
    expect(lateScore(0)).toBe(EARLY_SPAN);
    expect(lateScore(250)).toBeGreaterThan(lateScore(100));
  });
});
