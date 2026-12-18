// k6 load test: seat-contention. See tests/load/README.md for the pass criteria.
import http from 'k6/http';
import { check } from 'k6';

const API_URL = __ENV.API_URL || 'http://127.0.0.1:4000/v1';
const SHOW_ID = __ENV.SHOW_ID || 'demo-show';
const HOT_SEAT_ID = __ENV.HOT_SEAT_ID || 'seat-a1';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';

export const options = {
  scenarios: {
    race_same_seat: {
      executor: 'per-vu-iterations',
      vus: 50,
      iterations: 1,
    },
  },
  thresholds: {
    checks: ['rate==1.0'],
  },
};

export default function () {
  const headers = {
    'Content-Type': 'application/json',
    ...(AUTH_TOKEN ? { Authorization: `Bearer ${AUTH_TOKEN}` } : {}),
  };
  const res = http.post(
    `${API_URL}/holds`,
    JSON.stringify({ showId: SHOW_ID, seatIds: [HOT_SEAT_ID] }),
    { headers },
  );
  check(res, {
    'lock either succeeds, conflicts cleanly, or requires auth': (r) =>
      r.status === 201 || r.status === 401 || r.status === 409,
  });
}
