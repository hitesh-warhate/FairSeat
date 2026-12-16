/**
 * Every scheduled job. The worker owns the SCHEDULE (BullMQ repeatables, retries, back-off);
 * the API owns the LOGIC (POST /v1/internal/jobs/:name), next to the data it changes.
 */
export interface JobDef {
  name: string;
  priority: 'P0' | 'P1' | 'P2';
  everySeconds: number;
  purpose: string;
  /** Also run once as soon as the worker starts. */
  runOnStart?: boolean;
}

export const JOBS: JobDef[] = [
  { name: 'expire-bookings', priority: 'P0', everySeconds: 15, purpose: 'Marks unpaid bookings EXPIRED after their 8-minute hold (seats are already freed by Redis TTL).' },
  { name: 'expire-resale-offers', priority: 'P0', everySeconds: 15, purpose: 'Moves unanswered face-value offers to the next fan on the waiting list.' },
  { name: 'payment-reconciliation', priority: 'P0', everySeconds: 60, purpose: 'Closes unpaid orders whose bookings expired, so money dashboards stay exact.' },
  { name: 'sync-movies', priority: 'P0', everySeconds: 6 * 3600, runOnStart: true, purpose: 'Live catalogue: pulls movies now playing in India from TMDB and schedules showtimes (no-op until a TMDB key is set).' },
];
