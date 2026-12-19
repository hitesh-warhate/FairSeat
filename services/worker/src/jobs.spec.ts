import { describe, expect, it } from 'vitest';
import { JOBS } from './jobs';

describe('worker job definitions', () => {
  it('defines unique job names with positive schedules', () => {
    const names = JOBS.map((j) => j.name);
    expect(new Set(names).size).toBe(names.length);
    for (const job of JOBS) {
      expect(job.everySeconds).toBeGreaterThan(0);
      expect(job.purpose.trim().length).toBeGreaterThan(0);
    }
  });

  it('includes all required P0 background jobs', () => {
    const names = new Set(JOBS.map((j) => j.name));
    expect(names.has('expire-bookings')).toBe(true);
    expect(names.has('expire-resale-offers')).toBe(true);
    expect(names.has('payment-reconciliation')).toBe(true);
    expect(names.has('sync-movies')).toBe(true);
  });
});
