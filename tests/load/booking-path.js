// k6 load test: booking-path. See tests/load/README.md for the pass criteria.
import http from 'k6/http';
import { check, sleep } from 'k6';

const API_URL = __ENV.API_URL || 'http://127.0.0.1:4000/v1';

export const options = {
  scenarios: {
    catalog_and_fees: {
      executor: 'constant-arrival-rate',
      rate: 250,
      timeUnit: '1s',
      duration: '1m',
      preAllocatedVUs: 50,
      maxVUs: 500,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<250'],
  },
};

export default function () {
  const eventsRes = http.get(`${API_URL}/events`);
  check(eventsRes, { 'events 200': (r) => r.status === 200 });

  const feesRes = http.get(`${API_URL}/fees`);
  check(feesRes, {
    'fees 200': (r) => r.status === 200,
    'fees expose rate': (r) => r.json('feeRatePercent') !== undefined,
  });
  sleep(0.5);
}
