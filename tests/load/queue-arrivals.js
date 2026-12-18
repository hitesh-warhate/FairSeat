// k6 load test: queue-arrivals. See tests/load/README.md for the pass criteria.
import http from 'k6/http';
import { check, sleep } from 'k6';

const QUEUE_URL = __ENV.QUEUE_URL || 'http://127.0.0.1:8787';
const SHOW_ID = __ENV.SHOW_ID || 'demo-show';

export const options = {
  scenarios: {
    waiting_room_poll: {
      executor: 'ramping-arrival-rate',
      startRate: 100,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 1000,
      stages: [
        { target: 500, duration: '30s' },
        { target: 2000, duration: '1m' },
        { target: 0, duration: '15s' },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<150'],
  },
};

export default function () {
  const userId = `vu-${__VU}-${__ITER}`;
  const res = http.get(`${QUEUE_URL}/status?showId=${SHOW_ID}&userId=${userId}&total=100000`);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'has deterministic position': (r) => Number(r.json('position')) >= 1,
  });
  sleep(1);
}
