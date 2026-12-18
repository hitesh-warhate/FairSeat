import { describe, expect, it } from 'vitest';
import { estimateWaitSeconds, orderPreSaleQueue, preSaleRankScore } from './position';

describe('queue-edge position assignment', () => {
  it('assigns deterministic scores per user, show, and seed so refreshing cannot change rank', async () => {
    const a1 = await preSaleRankScore('u1', 'show-1', 'seed-a');
    const a2 = await preSaleRankScore('u1', 'show-1', 'seed-a');
    const b = await preSaleRankScore('u1', 'show-1', 'seed-b');
    expect(a1).toBe(a2);
    expect(a1).not.toBe(b);
  });

  it('orders pre-sale users uniquely and deterministically', async () => {
    const users = ['u1', 'u2', 'u3', 'u4', 'u2', 'u5'];
    const first = await orderPreSaleQueue(users, 'show-1', 'seed-x');
    const second = await orderPreSaleQueue([...users].reverse(), 'show-1', 'seed-x');
    expect(first).toEqual(second);
    expect(first).toHaveLength(5);
  });

  it('computes wait seconds cleanly and validates admission rate', () => {
    expect(estimateWaitSeconds(0, 500)).toBe(0);
    expect(estimateWaitSeconds(501, 500)).toBe(2);
    expect(() => estimateWaitSeconds(10, 0)).toThrow();
  });
});
